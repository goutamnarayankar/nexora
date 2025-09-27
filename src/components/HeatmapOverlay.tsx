import React, { useRef, useEffect } from 'react'

export default function HeatmapOverlay({ regions, file }: { regions: any[], file?: File | null }) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!regions || !imgRef.current || !canvasRef.current) return
    const img = imgRef.current
    const canvas = canvasRef.current
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0,0,canvas.width, canvas.height)
    regions.forEach((r: any) => {
      ctx.fillStyle = `rgba(255,0,0,${r.confidence ?? 0.5})`
      ctx.fillRect(r.x, r.y, r.width, r.height)
    })
  }, [regions])

  const src = file ? URL.createObjectURL(file) : undefined

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {file ? (
        <>
          <img ref={imgRef} src={src} alt="scan" style={{ width: '100%', display: 'block' }} onLoad={() => { /* trigger effect */ }} />
          <canvas ref={canvasRef} style={{ position: 'absolute', left: 0, top: 0 }} />
        </>
      ) : (
        <div className="text-sm text-muted-foreground">No image selected</div>
      )}
    </div>
  )
}
