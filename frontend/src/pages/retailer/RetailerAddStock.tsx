import { useEffect, useRef, useState } from "react";
import { productAPI, inventoryAPI } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ScanLine, Package, Calendar, Hash, DollarSign, Eye, EyeOff } from "lucide-react";

export default function RetailerAddStock() {
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState<any>(null);
  const [mfdDate, setMfdDate] = useState("");
  const [mfdText, setMfdText] = useState(""); // Manual or OCR recognized text
  const [expiryDate, setExpiryDate] = useState("");
  const [expiryText, setExpiryText] = useState(""); // Manual or OCR recognized text
  const [quantity, setQuantity] = useState("");
  const [price, setPrice] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showOcrText, setShowOcrText] = useState(false);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle'|'scanning'|'scanned'|'error'>('idle');
  const [ocrStatus, setOcrStatus] = useState<'idle'|'running'|'done'|'failed'>('idle');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // cleanup on unmount
    return () => {
      stopScanner();
    };
  }, []);

  const lookupBarcode = async () => {
    if (!barcode.trim()) {
      toast({ title: "Please enter or scan a barcode", variant: "destructive" });
      return;
    }
    setLookingUp(true);
    try {
      const res = await productAPI.lookupBarcode(barcode.trim());
      setProduct(res.data?.product || res.data);
      toast({ title: "Product found! ✅" });
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Product not found", variant: "destructive" });
      setProduct(null);
    } finally {
      setLookingUp(false);
    }
  };

  const startScanner = async () => {
    if (scanning) return;
    setScanning(true);
    setScanStatus('scanning');

    // Prefer native BarcodeDetector when available
    try {
      if ((window as any).BarcodeDetector) {
        const formats = ['ean_13','ean_8','code_128','upc_a','upc_e','code_39'];
        const detector = new (window as any).BarcodeDetector({ formats });
        const video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        videoRef.current = video;

        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = stream;

        // attach small preview
        const container = document.getElementById('scanner-preview');
        if (container) {
          container.innerHTML = '';
          container.appendChild(video);
        }

        const scanLoop = async () => {
          if (!scanning) return;
          try {
            const barcodes = await detector.detect(video);
            if (barcodes && barcodes.length) {
              const code = barcodes[0].rawValue;
              onBarcodeScanned(code);
              // vibrate if available
              if (navigator.vibrate) navigator.vibrate(150);
              await stopScanner();
              return;
            }
          } catch (e) {
            // ignore detection errors
          }
          requestAnimationFrame(scanLoop);
        };
        requestAnimationFrame(scanLoop);
        scannerRef.current = { stream, detector };
        setPermissionDenied(false);
        return;
      }
    } catch (e) {
      console.warn('BarcodeDetector not available', e);
    }

    // Fallback to html5-qrcode dynamic import
    try {
      const Html5QrcodeModule = await import('html5-qrcode');
      const Html5Qrcode = Html5QrcodeModule.Html5Qrcode || Html5QrcodeModule.default?.Html5Qrcode;
      const scanner = new Html5Qrcode('scanner-preview', { fps: 10, qrbox: 250 });
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          formatsToSupport: ['EAN_13','EAN_8','CODE_128','UPC_A','UPC_E','CODE_39']
        },
        (decoded) => {
          onBarcodeScanned(decoded);
          if (navigator.vibrate) navigator.vibrate(150);
          stopScanner();
        },
        (err) => {
          // ignore
        }
      );
    } catch (err) {
      setScanning(false);
      // handle permission errors
      if (err?.name === 'NotAllowedError' || err?.message?.toLowerCase()?.includes('permission')) {
        setPermissionDenied(true);
        toast({ title: 'Camera permission denied. Enable camera to use scanner.', variant: 'destructive' });
      } else {
        toast({ title: 'Camera scan not available on this device', variant: 'destructive' });
      }
    }
  };

  const stopScanner = async () => {
    setScanning(false);
    setScanStatus('idle');
    try {
      if (scannerRef.current) {
        if (scannerRef.current.stop) await scannerRef.current.stop();
        if (scannerRef.current.stream) {
          const tracks = scannerRef.current.stream.getTracks();
          tracks.forEach((t: MediaStreamTrack) => t.stop());
        }
      }
      const container = document.getElementById('scanner-preview');
      if (container) container.innerHTML = '';
      scannerRef.current = null;
    } catch (e) {
      console.warn('Error stopping scanner', e);
    }
  };

  const onBarcodeScanned = async (code: string) => {
    setBarcode(code);
    setLastScannedCode(code);
    setScanStatus('scanned');
    toast({ title: `Barcode scanned: ${code}` });
    // after barcode scanned, attempt OCR for dates on camera frame
    await attemptOcrFromCamera();
  };

  const attemptOcrFromCamera = async () => {
    try {
      setOcrStatus('running');
      // capture current frame from video if available
      const video = videoRef.current || document.querySelector('#scanner-preview video');
      if (!video) return;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // run Tesseract OCR dynamically
      const Tesseract = await import('tesseract.js');
      const { data } = await Tesseract.recognize(canvas, 'eng', { logger: () => {} });
      const text = data?.text || '';
      if (text) {
        // simple regex for dates like DD/MM/YYYY or MM/YYYY or YYYY-MM-DD
        const dateRegex = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})|(\d{1,2}[\/\-]\d{2,4})|(\d{4}[\-]\d{1,2}[\-]\d{1,2})/g;
        const matches = text.match(dateRegex) || [];
        if (matches.length) {
          // assign first to mfd, second to expiry if exists
          const parsed1 = parseDateString(matches[0]);
          const parsed2 = matches[1] ? parseDateString(matches[1]) : null;
          if (parsed1) setMfdDate(parsed1);
          if (parsed2) setExpiryDate(parsed2);
          setMfdText(matches[0] || '');
          setExpiryText(matches[1] || '');
          setShowOcrText(true);
          setOcrStatus('done');
          toast({ title: 'Dates recognized from packaging' });
        }
      }
    } catch (e) {
      console.warn('OCR failed', e);
      setOcrStatus('failed');
    }
  };

  const parseDateString = (s: string) => {
    // try to normalize to YYYY-MM-DD for input[type=date]
    try {
      const parts = s.replace(/\s+/g, '').replace(/\./g, '/').split(/[\/\-]/);
      if (parts.length === 3) {
        // could be D M YYYY or YYYY M D
        if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2,'0')}-${parts[2].padStart(2,'0')}`;
        return `20${parts[2].padStart(2,'0')}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
      }
      if (parts.length === 2) {
        // MM/YYYY -> set to first day
        const mm = parts[0].padStart(2,'0');
        const yy = parts[1].length===2?`20${parts[1]}`:parts[1];
        return `${yy}-${mm}-01`;
      }
    } catch (e) { return null; }
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) {
      toast({ title: "Please look up a product first", variant: "destructive" });
      return;
    }
    if (!expiryDate || !mfdDate || !quantity || !price) {
      toast({ title: "Please fill in all required fields (MFD, Expiry, Qty, Price)", variant: "destructive" });
      return;
    }
    const qty = parseInt(quantity);
    const priceNum = parseFloat(price);
    if (isNaN(qty) || qty <= 0) {
      toast({ title: "Please enter a valid quantity", variant: "destructive" });
      return;
    }
    if (isNaN(priceNum) || priceNum < 0) {
      toast({ title: "Please enter a valid price", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await inventoryAPI.addBatch({
        product_id: product.product_id,
        expiry_date: expiryDate,
        quantity_available: qty,
        mfd_date: mfdDate,
        price: priceNum,
      });
      toast({ title: "Stock added successfully! 📦" });
      setBarcode("");
      setProduct(null);
      setMfdDate("");
      setMfdText("");
      setExpiryDate("");
      setExpiryText("");
      setQuantity("");
      setPrice("");
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Failed to add stock", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Add Stock / Create Batch</h1>
        <p className="text-muted-foreground text-sm">Complete expiry tracking dataset: scan barcode, recognize dates, set price</p>
      </div>

      {/* Step 1: Barcode Lookup */}
      <div className="rounded-xl border bg-card p-5 shadow-soft mb-6">
        <div className="flex items-center gap-2 mb-4">
          <ScanLine className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Step 1: Scan Barcode</h2>
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Scan barcode or type manually"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            className="flex-1"
            onKeyDown={(e) => e.key === "Enter" && lookupBarcode()}
          />
          <Button onClick={lookupBarcode} disabled={lookingUp}>
            {lookingUp ? "Looking up..." : "Look Up"}
          </Button>
          <Button variant={scanning ? 'destructive' : 'secondary'} onClick={() => (scanning ? stopScanner() : startScanner())}>
            {scanning ? 'Stop Scan' : 'Start Camera Scan'}
          </Button>
        </div>
        <div id="scanner-preview" className="mt-3 rounded-md overflow-hidden bg-black/5" style={{ minHeight: 120 }} />

        {/* Scanner status + retry controls */}
        <div className="mt-3 flex items-start gap-3">
          <div className="p-3 border rounded-md bg-card">
            <div className="text-sm font-medium">Scanner: <span className="font-normal">{scanStatus}</span></div>
            <div className="text-xs text-muted-foreground">OCR: <span className="font-medium">{ocrStatus}</span></div>
            {permissionDenied && (
              <div className="mt-2 text-sm text-destructive">
                Camera permission denied. <Button size="sm" variant="ghost" onClick={() => { setPermissionDenied(false); startScanner(); }}>Retry Camera</Button>
              </div>
            )}
            {!permissionDenied && scanStatus !== 'scanning' && (
              <div className="mt-2"><Button size="sm" variant="outline" onClick={() => startScanner()}>Retry Scan</Button></div>
            )}
            {ocrStatus === 'failed' && (
              <div className="mt-2"><Button size="sm" onClick={() => attemptOcrFromCamera()}>Retry OCR</Button></div>
            )}
            {lastScannedCode && <div className="mt-2 text-xs text-muted-foreground">Last scanned: {lastScannedCode}</div>}
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-2">💡 Camera scan preferred; use manual entry as fallback.</p>
        </div>
        <p className="text-xs text-muted-foreground mt-2">💡 Use barcode scanner or manual entry</p>
      </div>

      {/* Product Info */}
      {product && (
        <div className="rounded-xl border bg-card p-5 shadow-soft mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Package className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Product: {product.product_name}</h2>
          </div>
          <div className="grid gap-2 text-sm">
            <p><span className="text-muted-foreground">Brand:</span> {product.brand}</p>
            <p><span className="text-muted-foreground">Category:</span> {product.category}</p>
            <p><span className="text-muted-foreground">Unit:</span> {product.unit}</p>
          </div>
        </div>
      )}

      {/* Batch Details */}
      {product && (
        <form onSubmit={handleSave} className="rounded-xl border bg-card p-5 shadow-soft">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Step 2: Batch Details & Pricing</h2>
          </div>

          {/* Manufacturing Date */}
          <div className="mb-4">
            <Label>Manufacturing Date (MFD) *</Label>
            <div className="space-y-2 mt-1">
              <Input
                type="date"
                value={mfdDate}
                onChange={(e) => setMfdDate(e.target.value)}
                placeholder="Select or scan date"
              />
              <Input
                type="text"
                placeholder="Recognized text (e.g., 'MFD: 12/2024') — auto-filled from OCR or manual"
                value={mfdText}
                onChange={(e) => setMfdText(e.target.value)}
                className="text-xs"
              />
              <p className="text-xs text-muted-foreground">📷 Scan/OCR from wrapper or enter date manually above</p>
            </div>
          </div>

          {/* Expiry Date */}
          <div className="mb-4">
            <Label>Expiry Date (Best Before / Use Before) *</Label>
            <div className="space-y-2 mt-1">
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                placeholder="Select or scan date"
              />
              <Input
                type="text"
                placeholder="Recognized text (e.g., 'Best Before: 12/2025') — auto-filled from OCR or manual"
                value={expiryText}
                onChange={(e) => setExpiryText(e.target.value)}
                className="text-xs"
              />
              <p className="text-xs text-muted-foreground">📷 Scan/OCR from wrapper or enter date manually above</p>
            </div>
          </div>

          {/* Quantity */}
          <div className="grid gap-4 sm:grid-cols-2 mb-4">
            <div>
              <Label className="flex items-center gap-1">
                <Hash className="h-3 w-3" /> Quantity in Batch *
              </Label>
              <Input
                type="number"
                min="1"
                placeholder="e.g., 50"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" /> Price per Unit *
              </Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 5.99"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Info Display */}
          {quantity && price && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-900">
                <strong>Total Batch Value:</strong> {quantity} units × ${price} = <strong>${(parseInt(quantity || 0) * parseFloat(price || 0)).toFixed(2)}</strong>
              </p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? "Saving..." : "✅ Create Batch & Track Expiry"}
          </Button>
        </form>
      )}
    </div>
  );
}
