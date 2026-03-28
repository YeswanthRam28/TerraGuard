import { useState, useEffect, useRef } from 'react';

export interface SensorReading {
  timestamp: string;
  device_id: string;
  lat: number;
  lng: number;
  magnitude: number;
  accel_x: number;
  accel_y: number;
  accel_z: number;
  gyro_x: number;
  gyro_y: number;
  gyro_z: number;
  pir_status: number;
  distance_cm: number;
  ir_analog: number;
  ldr_value: number;
  is_dark: boolean;
  rssi: number;
  satellites: number;
}

export interface AlertEvent {
  id: number;
  timestamp: string;
  confidence: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  reasons: string[];
  lat: number;
  lng: number;
  device_id: string;
}

function calcConfidence(r: SensorReading): { confidence: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  if (r.magnitude > 1.8) { score += 35; reasons.push('Vibration spike'); }
  if (r.pir_status === 1) { score += 25; reasons.push('Motion detected'); }
  if (r.distance_cm < 500) { score += 20; reasons.push('Vehicle nearby'); }
  if (r.is_dark) { score += 10; reasons.push('Nighttime confirmed'); }
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 5) { score += 10; reasons.push('After-hours operation'); }
  return { confidence: Math.min(score, 100), reasons };
}

function riskLevel(c: number): AlertEvent['risk_level'] {
  if (c > 80) return 'CRITICAL';
  if (c > 60) return 'HIGH';
  if (c >= 40) return 'MEDIUM';
  return 'LOW';
}

function randomReading(alertMode: boolean): SensorReading {
  const mag = alertMode ? 1.9 + Math.random() * 0.6 : 0.3 + Math.random() * 1.2;
  return {
    timestamp: new Date().toISOString(),
    device_id: 'terraguard_node_01',
    lat: 11.1271 + (Math.random() - 0.5) * 0.001,
    lng: 78.6569 + (Math.random() - 0.5) * 0.001,
    magnitude: +mag.toFixed(2),
    accel_x: +(mag * 0.47 + (Math.random() - 0.5) * 0.1).toFixed(2),
    accel_y: +(mag * 0.41 + (Math.random() - 0.5) * 0.1).toFixed(2),
    accel_z: +(mag * 0.77 + (Math.random() - 0.5) * 0.1).toFixed(2),
    gyro_x: +(Math.random() * 0.5).toFixed(2),
    gyro_y: +(Math.random() * 0.3).toFixed(2),
    gyro_z: +(Math.random() * 0.2).toFixed(2),
    pir_status: alertMode ? 1 : Math.random() > 0.7 ? 1 : 0,
    distance_cm: alertMode ? 200 + Math.random() * 200 : 600 + Math.random() * 400,
    ir_analog: alertMode ? 600 + Math.floor(Math.random() * 200) : 100 + Math.floor(Math.random() * 200),
    ldr_value: 187 + Math.floor((Math.random() - 0.5) * 50),
    is_dark: true,
    rssi: -55 - Math.floor(Math.random() * 20),
    satellites: 6 + Math.floor(Math.random() * 3),
  };
}

const HISTORY_SIZE = 30;

export function useSensorSimulator() {
  const [reading, setReading] = useState<SensorReading>(() => randomReading(false));
  const [history, setHistory] = useState<SensorReading[]>(() => Array.from({ length: HISTORY_SIZE }, () => randomReading(false)));
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);
  const [confidence, setConfidence] = useState(0);
  const [reasons, setReasons] = useState<string[]>([]);
  const alertIdRef = useRef(1);
  // Cycle: 15s calm, 10s alert, 15s calm...
  const phaseRef = useRef<'calm' | 'alert'>('calm');
  const phaseCountRef = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      phaseCountRef.current += 1;
      if (phaseRef.current === 'calm' && phaseCountRef.current > 8) {
        phaseRef.current = 'alert'; phaseCountRef.current = 0;
      } else if (phaseRef.current === 'alert' && phaseCountRef.current > 5) {
        phaseRef.current = 'calm'; phaseCountRef.current = 0;
      }
      const r = randomReading(phaseRef.current === 'alert');
      const { confidence: c, reasons: rs } = calcConfidence(r);
      setReading(r);
      setHistory(prev => [...prev.slice(-(HISTORY_SIZE - 1)), r]);
      setConfidence(c);
      setReasons(rs);
      if (c > 60) {
        const ev: AlertEvent = {
          id: alertIdRef.current++,
          timestamp: r.timestamp,
          confidence: c,
          risk_level: riskLevel(c),
          reasons: rs,
          lat: r.lat,
          lng: r.lng,
          device_id: r.device_id,
        };
        setAlerts(prev => [ev, ...prev].slice(0, 20));
      }
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  return { reading, history, alerts, confidence, reasons, riskLevel: riskLevel(confidence) };
}
