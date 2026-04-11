'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Loader2, Play, ScanLine, Square, Video, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LIVE_VIDEO_FRAME_INTERVAL_MS, createLiveVideoFrameName, getLiveVideoFrameContext } from '@/lib/live-video'

interface LiveVideoAnalysisProps {
  disabled?: boolean
  isAnalyzing?: boolean
  onAnalyzeFrame: (file: File, context: string) => Promise<void> | void
  onClose: () => void
}

export function LiveVideoAnalysis({ disabled, isAnalyzing, onAnalyzeFrame, onClose }: LiveVideoAnalysisProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<number | null>(null)
  const captureInFlightRef = useRef(false)
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [frameCount, setFrameCount] = useState(0)
  const [lastCaptureAt, setLastCaptureAt] = useState<number | null>(null)

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setIsCameraOn(false)
  }, [])

  useEffect(() => stopCamera, [stopCamera])

  const captureFrame = useCallback(async () => {
    if (disabled || isAnalyzing || captureInFlightRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

    const width = video.videoWidth || 960
    const height = video.videoHeight || 540
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) return

    captureInFlightRef.current = true
    context.drawImage(video, 0, 0, width, height)

    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/jpeg', 0.78)
      })
      if (!blob) throw new Error('Could not capture the camera frame.')

      const nextFrame = frameCount + 1
      const file = new File([blob], createLiveVideoFrameName(), { type: 'image/jpeg' })
      await onAnalyzeFrame(file, getLiveVideoFrameContext(nextFrame))
      setFrameCount(nextFrame)
      setLastCaptureAt(Date.now())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Live video analysis failed.')
    } finally {
      captureInFlightRef.current = false
    }
  }, [disabled, frameCount, isAnalyzing, onAnalyzeFrame])

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not supported in this browser.')
      return
    }

    setIsStarting(true)
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setIsCameraOn(true)
    } catch {
      setError('Camera permission was blocked or no camera was found.')
    } finally {
      setIsStarting(false)
    }
  }

  useEffect(() => {
    if (!isCameraOn) return
    intervalRef.current = window.setInterval(() => {
      void captureFrame()
    }, LIVE_VIDEO_FRAME_INTERVAL_MS)
    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [captureFrame, isCameraOn])

  const closePanel = () => {
    stopCamera()
    onClose()
  }

  return (
    <div className="mb-3 overflow-hidden rounded-lg border border-primary/20 bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-primary/5 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Video className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">Live field scan</p>
            <p className="text-[11px] text-muted-foreground">Auto-analyzes one frame every 15 seconds</p>
          </div>
        </div>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={closePanel} title="Close live video">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_180px]">
        <div className="relative aspect-video overflow-hidden rounded-md bg-black">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          {!isCameraOn && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/80 px-4 text-center">
              <Camera className="h-7 w-7 text-primary" />
              <p className="text-sm font-medium text-foreground">Point your camera at the crop, leaf, soil, or pest area.</p>
              <p className="text-xs text-muted-foreground">Your video stays in the browser. Only captured frames are sent for analysis.</p>
            </div>
          )}
          {isAnalyzing && (
            <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-full bg-background/90 px-3 py-1 text-xs text-foreground shadow">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Analyzing frame
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between gap-3">
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2">
              <span>Frames checked</span>
              <span className="font-semibold text-foreground">{frameCount}</span>
            </div>
            <div className="rounded-md bg-muted/50 px-3 py-2">
              <span>Last scan</span>
              <p className="mt-1 font-medium text-foreground">
                {lastCaptureAt ? new Date(lastCaptureAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Not yet'}
              </p>
            </div>
            {error && (
              <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-destructive">
                {error}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {!isCameraOn ? (
              <Button type="button" onClick={startCamera} disabled={disabled || isStarting} className="rounded-md">
                {isStarting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
                Start camera
              </Button>
            ) : (
              <>
                <Button type="button" onClick={() => void captureFrame()} disabled={disabled || isAnalyzing} className="rounded-md">
                  {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ScanLine className="mr-2 h-4 w-4" />}
                  Analyze now
                </Button>
                <Button type="button" variant="outline" onClick={stopCamera} className="rounded-md">
                  <Square className="mr-2 h-4 w-4" />
                  Stop camera
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
