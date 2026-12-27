import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, Square, Loader2, Sparkles, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const WAVE_BARS = [20, 42, 65, 34, 80, 52, 70, 38, 60, 28, 72, 46];

const VoiceRecorder = ({ onTextCaptured, isProcessing }) => {
  const { t, i18n } = useTranslation();
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [audioLevels, setAudioLevels] = useState(WAVE_BARS);

  const recognitionRef = useRef(null);
  const silenceTimer = useRef(null);
  const finalTranscriptRef = useRef('');
  const isRecordingRef = useRef(false);
  const audioCtxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevels(WAVE_BARS);
  }, []);

  const stopRecording = useCallback(() => {
    isRecordingRef.current = false;
    setIsRecording(false);
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
    }
    stopAudioMeter();
  }, [stopAudioMeter]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = i18n.language === 'en' ? 'en-IN' : 'hi-IN';

      recognition.onresult = (event) => {
        let interim = '';
        let finalStr = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalStr += piece + ' ';
          } else {
            interim += piece;
          }
        }
        if (finalStr) {
          finalTranscriptRef.current += finalStr;
          setTranscript(finalTranscriptRef.current);
        }
        setInterimTranscript(interim);

        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        silenceTimer.current = setTimeout(() => {
          if (isRecordingRef.current) {
            stopRecording();
          }
        }, 2500);
      };

      recognition.onerror = (event) => {
        if (event.error === 'no-speech' || event.error === 'aborted') return;
        setErrorMsg(`${t('voice.err_speech')}: ${event.error}`);
        isRecordingRef.current = false;
        setIsRecording(false);
        stopAudioMeter();
      };

      recognition.onend = () => {
        if (isRecordingRef.current) {
          try {
            recognition.start();
          } catch {
            isRecordingRef.current = false;
            setIsRecording(false);
            stopAudioMeter();
          }
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      if (recognitionRef.current) {
        isRecordingRef.current = false;
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      stopAudioMeter();
    };
  }, [i18n.language, t, stopRecording, stopAudioMeter]);

  const startAudioMeter = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const update = () => {
        if (!isRecordingRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        const mapped = WAVE_BARS.map((_, i) => {
          const val = dataArray[i % dataArray.length] || 0;
          return Math.max(16, Math.min(100, Math.round((val / 255) * 100)));
        });
        setAudioLevels(mapped);
        rafRef.current = requestAnimationFrame(update);
      };
      rafRef.current = requestAnimationFrame(update);
    } catch {
      // SpeechRecognition operates safely even without AudioContext meter
    }
  };

  const startRecording = () => {
    if (!recognitionRef.current) {
      setErrorMsg(t('voice.err_browser'));
      return;
    }
    setErrorMsg('');
    setTranscript('');
    setInterimTranscript('');
    finalTranscriptRef.current = '';
    try {
      recognitionRef.current.start();
      isRecordingRef.current = true;
      setIsRecording(true);
      startAudioMeter();
    } catch (e) {
      setErrorMsg(`${t('voice.err_mic')}: ${e.message}`);
    }
  };

  const handleManualSubmit = () => {
    const fullText = (transcript + ' ' + interimTranscript).trim();
    if (fullText) {
      stopRecording();
      onTextCaptured(fullText);
    } else {
      setErrorMsg(t('voice.err_empty'));
    }
  };

  const speechUnsupported =
    typeof window !== 'undefined' &&
    !window.SpeechRecognition &&
    !window.webkitSpeechRecognition;

  return (
    <div className="w-full flex flex-col items-center space-y-6">
      <div className="relative flex items-center justify-center pt-2">
        {isRecording && (
          <span
            className="absolute w-32 h-32 rounded-full border-2 border-[#C63737]/40 animate-ping"
            aria-hidden="true"
          />
        )}

        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isProcessing}
          aria-label={isRecording ? t('voice.tap_stop') : t('voice.tap_speak')}
          className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg cursor-pointer ${
            isRecording
              ? 'bg-[#C63737] hover:bg-[#A62828] scale-105'
              : 'bg-[#2457E6] hover:bg-[#1746C5] hover:scale-105'
          } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isProcessing ? (
            <Loader2 className="w-9 h-9 text-white animate-spin" />
          ) : isRecording ? (
            <Square className="w-8 h-8 text-white fill-white" />
          ) : (
            <Mic className="w-9 h-9 text-white" />
          )}
        </button>
      </div>

      {isRecording && (
        <div
          className="flex items-center justify-center gap-1.5 h-10 px-4 py-1.5 rounded-full bg-[#FDF2F2] border border-[#F5C6C6]"
          aria-live="polite"
        >
          <span className="w-2 h-2 rounded-full bg-[#C63737] animate-pulse mr-1" />
          {audioLevels.map((lvl, i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-[#2457E6] transition-all duration-75"
              style={{ height: `${Math.max(6, Math.round((lvl / 100) * 28))}px` }}
            />
          ))}
        </div>
      )}

      <div className="text-center space-y-1">
        <p className="font-bold text-base text-[#102443] font-[var(--font-heading)]">
          {isProcessing ? t('voice.processing') : isRecording ? t('voice.listening') : t('voice.tap_speak')}
        </p>
        <p className="text-xs text-[#58677C] flex items-center justify-center gap-1.5">
          {isRecording ? (
            t('voice.tap_stop')
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#FFBC42]" /> {t('voice.subtitle')}
            </>
          )}
        </p>
      </div>

      {(errorMsg || speechUnsupported) && (
        <div
          role="alert"
          className="w-full px-4 py-3 rounded-xl text-xs font-medium text-center bg-[#FDF2F2] border border-[#F5C6C6] text-[#C63737]"
        >
          {errorMsg || t('voice.err_browser')}
        </div>
      )}

      {(transcript || interimTranscript) && (
        <div className="w-full rounded-2xl p-5 bg-[#FFFCF5] border border-[#D2DAE6] space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#58677C]">
            {t('voice.captured_text')}
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-[#102443]">
            {transcript}
            <span className="italic text-[#58677C]">{interimTranscript}</span>
          </p>

          <button
            type="button"
            onClick={handleManualSubmit}
            disabled={isProcessing}
            className="btn-primary w-full py-3 text-sm disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('voice.submitting')}</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{t('voice.submit_btn')}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;
