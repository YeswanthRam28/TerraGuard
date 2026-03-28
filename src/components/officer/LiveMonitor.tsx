import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSensorSimulator } from '../../hooks/useSensorSimulator';
import { useAppStore } from '../../store/useAppStore';
import ConfidenceMeter from '../dashboard/ConfidenceMeter';
import RadarChart from '../dashboard/RadarChart';
import VibrationChart from '../dashboard/VibrationChart';
import GyroChart from '../dashboard/GyroChart';
import GpsMap from '../dashboard/GpsMap';
import { Zap, Eye, Ruler, Droplets, Sun, Wifi, Satellite, Clock, Bell, Volume2 } from 'lucide-react';

export function LiveMonitor() {
  const { reading, history, confidence, reasons, riskLevel } = useSensorSimulator();
  const [buzzerOn, setBuzzerOn] = useState(false);
  const isAlert = confidence > 60;

  return (
    <div className="space-y-4">
      {/* Alert Banner */}
      <AnimatePresence>
        {isAlert && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-3">
            <Bell className="w-4 h-4 text-red-400 animate-pulse flex-shrink-0" />
            <p className="text-red-300 text-xs font-label flex-1">
              <span className="font-bold">⚠ ALERT</span> — {reasons.join(' · ')}
            </p>
            <button onClick={() => setBuzzerOn(v => !v)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-label font-bold border transition-all
                ${buzzerOn ? 'bg-red-500 border-red-400 text-white animate-pulse' : 'bg-white/5 border-white/20 text-white/50 hover:border-red-400 hover:text-red-400'}`}>
              <Volume2 className="w-3 h-3" />
              {buzzerOn ? 'BUZZER ON' : 'BUZZER OFF'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Row 1: Confidence + Radar + GPS */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-3 min-h-[200px]"><ConfidenceMeter confidence={confidence} riskLevel={riskLevel} reasons={reasons} /></div>
        <div className="col-span-3 min-h-[200px]"><RadarChart reading={reading} /></div>
        <div className="col-span-6 min-h-[200px]"><GpsMap reading={reading} confidence={confidence} /></div>
      </div>

      {/* Row 2: Vibration + Gyro */}
      <div className="grid grid-cols-2 gap-4">
        <VibrationChart history={history} />
        <GyroChart history={history} />
      </div>

      {/* Row 3: Stat Cards */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { icon: <Eye className="w-4 h-4"/>, label: 'PIR Motion', value: reading.pir_status ? 'DETECTED' : 'CLEAR', alert: reading.pir_status === 1 },
          { icon: <Ruler className="w-4 h-4"/>, label: 'Distance', value: `${reading.distance_cm.toFixed(0)} cm`, alert: reading.distance_cm < 500 },
          { icon: <Droplets className="w-4 h-4"/>, label: 'IR Turbidity', value: reading.ir_analog, alert: reading.ir_analog > 600 },
          { icon: <Sun className="w-4 h-4"/>, label: 'Light', value: reading.is_dark ? '🌙 NIGHT' : '☀️ DAY', alert: false },
          { icon: <Wifi className="w-4 h-4"/>, label: 'RSSI', value: `${reading.rssi} dBm`, alert: reading.rssi < -80 },
        ].map((s, i) => (
          <div key={i} className={`bg-[#111a19] border rounded-2xl p-4 ${s.alert ? 'border-orange-500/30' : 'border-white/8'}`}>
            <div className="flex items-center gap-2 mb-2 text-white/30">{s.icon}<span className="text-[10px] font-label uppercase tracking-widest">{s.label}</span></div>
            <p className={`font-label font-bold text-sm ${s.alert ? 'text-orange-400' : 'text-white'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Footer node info */}
      <div className="bg-[#111a19] border border-white/8 rounded-2xl px-5 py-3 flex items-center gap-8 text-[10px] font-label text-white/30">
        <span className="flex items-center gap-1.5"><Wifi className="w-3 h-3" /> {reading.rssi} dBm</span>
        <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> Uptime: 23h 14m</span>
        <span className="flex items-center gap-1.5"><Satellite className="w-3 h-3" /> {reading.satellites} sats</span>
        <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" /> Heap: 214 KB free</span>
        <span className="ml-auto text-[9px]">terraguard_node_01 · {new Date(reading.timestamp).toLocaleTimeString()}</span>
      </div>
    </div>
  );
}
