import React, { useRef, useEffect } from 'react'

export default function OverlaySimulator({ file }: { file?: File | null }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!file || !videoRef.current) return
    const url = URL.createObjectURL(file)
    const v = videoRef.current
    v.src = url
    v.play()
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!

    const render = () => {
      if (v.paused || v.ended) return
      canvas.width = v.videoWidth
      canvas.height = v.videoHeight
      ctx.drawImage(v, 0, 0)
      // Simulate overlay: draw random boxes
      ctx.strokeStyle = 'rgba(255,0,0,0.8)'
      ctx.lineWidth = 3
      ctx.strokeRect(50,50,120,80)
      requestAnimationFrame(render)
    }
    v.addEventListener('play', () => requestAnimationFrame(render))
    return () => { v.pause(); URL.revokeObjectURL(url) }
  }, [file])

  return (
    <div style={{ position: 'relative' }}>
      <video ref={videoRef} controls style={{ width: '100%', display: 'block' }} />
      <canvas ref={canvasRef} style={{ position: 'absolute', left: 0, top: 0 }} />
    </div>
  )
}
