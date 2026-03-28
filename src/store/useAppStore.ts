/**
 * TerraGuard Global App Store
 * Simulates full backend state: alerts, FIRs, messages, SMS, chain-of-custody, nodes
 */

import { useState, useEffect, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED';
export type FIRStatus = 'DRAFT' | 'FILED' | 'SUBMITTED_TO_COURT' | 'REVIEWED';

export interface Alert {
  id: string;          // e.g. TG-2025-0042
  timestamp: string;
  confidence: number;
  risk_level: RiskLevel;
  reasons: string[];
  lat: number;
  lng: number;
  device_id: string;
  location_name: string;
  status: AlertStatus;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_by?: string;
  resolved_at?: string;
  resolve_note?: string;
  sensor_snapshot: SensorSnapshot;
  officer_note?: string;
}

export interface SensorSnapshot {
  magnitude: number;
  pir_status: number;
  distance_cm: number;
  ir_analog: number;
  ldr_value: number;
  is_dark: boolean;
  rssi: number;
  satellites: number;
  accel_x: number; accel_y: number; accel_z: number;
  gyro_x: number;  gyro_y: number;  gyro_z: number;
}

export interface FIR {
  id: string;          // e.g. TN/MET/2025/0312
  alert_id: string;
  incident_time: string;
  incident_location: string;
  nature_of_offence: string;
  evidence_ref: string;
  sensor_summary: string;
  confidence: number;
  reporting_officer: string;
  station: string;
  additional_notes: string;
  status: FIRStatus;
  created_at: string;
  filed_at?: string;
  submitted_at?: string;
}

export interface Message {
  id: string;
  author_role: 'officer' | 'police';
  author_name: string;
  text: string;
  alert_id?: string;
  timestamp: string;
}

export interface SMSEntry {
  id: string;
  alert_id: string;
  recipient: string;
  content: string;
  status: 'DELIVERED' | 'FAILED' | 'PENDING';
  timestamp: string;
}

export interface CustodyEntry {
  id: string;
  alert_id: string;
  action: string;
  actor_role: string;
  actor_name: string;
  timestamp: string;
  details?: string;
}

export interface NodeInfo {
  id: string;
  label: string;
  location: string;
  lat: number; lng: number;
  last_seen: string;
  uptime_ms: number;
  rssi: number;
  free_heap: number;
  satellites: number;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

const LOCATIONS = [
  'Cauvery River, Km 42.3, Mettur',
  'Cauvery River, Km 38.1, Bhavani',
  'Palar River, Km 12.7, Vellore',
  'Cauvery River, Km 51.0, Salem',
];

function makeSnapshot(alertMode: boolean): SensorSnapshot {
  const mag = alertMode ? 2.0 + Math.random() * 0.5 : 0.4 + Math.random() * 0.8;
  return {
    magnitude: +mag.toFixed(2),
    accel_x: +(mag * 0.47).toFixed(2), accel_y: +(mag * 0.41).toFixed(2), accel_z: +(mag * 0.77).toFixed(2),
    gyro_x: +(Math.random() * 0.5).toFixed(2), gyro_y: +(Math.random() * 0.3).toFixed(2), gyro_z: +(Math.random() * 0.2).toFixed(2),
    pir_status: alertMode ? 1 : 0,
    distance_cm: alertMode ? 280 + Math.random() * 150 : 700 + Math.random() * 300,
    ir_analog: alertMode ? 620 + Math.floor(Math.random() * 200) : 120 + Math.floor(Math.random() * 100),
    ldr_value: 180 + Math.floor(Math.random() * 40),
    is_dark: true,
    rssi: -55 - Math.floor(Math.random() * 20),
    satellites: 6 + Math.floor(Math.random() * 3),
  };
}

function hoursAgo(h: number, mExtra = 0) {
  const d = new Date();
  d.setHours(d.getHours() - h);
  d.setMinutes(d.getMinutes() - mExtra);
  return d.toISOString();
}

function makeAlertId(n: number) { return `TG-2025-${String(n).padStart(4, '0')}`; }
function makeFIRId(station: string, n: number) {
  const abbr = station === 'Mettur' ? 'MET' : station === 'Bhavani' ? 'BHV' : 'VEL';
  return `TN/${abbr}/2025/${String(n).padStart(4, '0')}`;
}

const SEED_ALERTS: Alert[] = [
  {
    id: makeAlertId(42), timestamp: hoursAgo(9, 26), confidence: 87, risk_level: 'CRITICAL',
    reasons: ['Vibration spike', 'Motion detected', 'Vehicle nearby', 'Nighttime confirmed'],
    lat: 11.1271, lng: 78.6569, device_id: 'terraguard_node_01',
    location_name: LOCATIONS[0], status: 'RESOLVED',
    acknowledged_by: 'Officer Ramesh K.', acknowledged_at: hoursAgo(9, 5),
    resolved_by: 'Officer Ramesh K.', resolved_at: hoursAgo(8, 50),
    resolve_note: 'Patrol dispatched, tyre tracks found near bank.',
    officer_note: 'Heavy vehicle tracks visible near Node 01 perimeter.',
    sensor_snapshot: makeSnapshot(true),
  },
  {
    id: makeAlertId(41), timestamp: hoursAgo(18, 48), confidence: 74, risk_level: 'HIGH',
    reasons: ['Vibration spike', 'Motion detected', 'Vehicle nearby'],
    lat: 11.4485, lng: 77.6240, device_id: 'terraguard_node_02',
    location_name: LOCATIONS[1], status: 'ACKNOWLEDGED',
    acknowledged_by: 'Officer Priya S.', acknowledged_at: hoursAgo(18, 30),
    officer_note: 'Two vehicles spotted moving away as patrol approached.',
    sensor_snapshot: makeSnapshot(true),
  },
  {
    id: makeAlertId(39), timestamp: hoursAgo(31, 2), confidence: 93, risk_level: 'CRITICAL',
    reasons: ['Vibration spike', 'Motion detected', 'Vehicle nearby', 'Nighttime confirmed', 'After-hours operation'],
    lat: 12.9165, lng: 79.1325, device_id: 'terraguard_node_03',
    location_name: LOCATIONS[2], status: 'RESOLVED',
    acknowledged_by: 'Officer Arjun M.', acknowledged_at: hoursAgo(30, 45),
    resolved_by: 'Officer Arjun M.', resolved_at: hoursAgo(29, 10),
    officer_note: 'JCB excavator found abandoned near riverbed.',
    sensor_snapshot: makeSnapshot(true),
  },
  {
    id: makeAlertId(38), timestamp: hoursAgo(2, 10), confidence: 81, risk_level: 'CRITICAL',
    reasons: ['Vibration spike', 'Motion detected', 'Nighttime confirmed'],
    lat: 11.6500, lng: 78.1500, device_id: 'terraguard_node_01',
    location_name: LOCATIONS[3], status: 'NEW',
    sensor_snapshot: makeSnapshot(true),
  },
];

const SEED_FIRS: FIR[] = [
  {
    id: makeFIRId('Mettur', 312), alert_id: makeAlertId(42),
    incident_time: hoursAgo(9, 26), incident_location: LOCATIONS[0],
    nature_of_offence: 'Illegal Sand Mining under MM(DR) Act 1957',
    evidence_ref: makeAlertId(42),
    sensor_summary: 'Vibration: 2.14g, Motion: YES, Distance: 312cm',
    confidence: 87, reporting_officer: 'Sub-Inspector Arjun Prasad',
    station: 'Mettur', additional_notes: 'Tyre tracks photographed. No suspect apprehended on scene.',
    status: 'FILED', created_at: hoursAgo(8, 45), filed_at: hoursAgo(8, 44),
  },
  {
    id: makeFIRId('Bhavani', 301), alert_id: makeAlertId(41),
    incident_time: hoursAgo(18, 48), incident_location: LOCATIONS[1],
    nature_of_offence: 'Illegal Sand Mining under MM(DR) Act 1957',
    evidence_ref: makeAlertId(41),
    sensor_summary: 'Vibration: 2.31g, Motion: YES, Distance: 390cm',
    confidence: 74, reporting_officer: 'Inspector Kavitha R.',
    station: 'Bhavani', additional_notes: '',
    status: 'SUBMITTED_TO_COURT', created_at: hoursAgo(18, 0), filed_at: hoursAgo(17, 30), submitted_at: hoursAgo(14, 0),
  },
  {
    id: makeFIRId('Vellore', 289), alert_id: makeAlertId(39),
    incident_time: hoursAgo(31, 2), incident_location: LOCATIONS[2],
    nature_of_offence: 'Illegal Sand Mining under MM(DR) Act 1957',
    evidence_ref: makeAlertId(39),
    sensor_summary: 'Vibration: 2.58g, Motion: YES, Distance: 245cm',
    confidence: 93, reporting_officer: 'SI Ravi Kumar',
    station: 'Vellore', additional_notes: 'JCB registration plate noted in officer report.',
    status: 'DRAFT', created_at: hoursAgo(29, 0),
  },
];

const SEED_MESSAGES: Message[] = [
  { id: 'm1', author_role: 'officer', author_name: 'Officer Ramesh K.', text: 'Alert TG-2025-0042 confirmed — vehicle tracks near bank. Requesting police backup.', alert_id: makeAlertId(42), timestamp: hoursAgo(9, 5) },
  { id: 'm2', author_role: 'police', author_name: 'SI Arjun Prasad', text: 'Acknowledged. Unit dispatched from Mettur station ETA 20 minutes.', timestamp: hoursAgo(8, 55) },
  { id: 'm3', author_role: 'officer', author_name: 'Officer Ramesh K.', text: 'Area clear. Miners fled. Evidence secured. FIR can proceed.', alert_id: makeAlertId(42), timestamp: hoursAgo(8, 40) },
  { id: 'm4', author_role: 'police', author_name: 'SI Arjun Prasad', text: 'FIR filed: TN/MET/2025/0312. Forwarding to court.', timestamp: hoursAgo(8, 20) },
];

const SEED_SMS: SMSEntry[] = [
  { id: 's1', alert_id: makeAlertId(42), recipient: '+91-9876540001', content: 'TerraGuard ALERT — Mining detected at Cauvery River Km 42.3. Confidence: 87%. GPS: maps.google.com/?q=11.1271,78.6569. Time: 02:34 AM. Node: node_01', status: 'DELIVERED', timestamp: hoursAgo(9, 26) },
  { id: 's2', alert_id: makeAlertId(42), recipient: '+91-9876540002', content: 'TerraGuard ALERT — Mining detected at Cauvery River Km 42.3. Confidence: 87%. GPS: maps.google.com/?q=11.1271,78.6569. Time: 02:34 AM. Node: node_01', status: 'DELIVERED', timestamp: hoursAgo(9, 26) },
  { id: 's3', alert_id: makeAlertId(41), recipient: '+91-9876540003', content: 'TerraGuard ALERT — Mining detected at Cauvery River Km 38.1. Confidence: 74%. GPS: maps.google.com/?q=11.4485,77.6240. Time: 09:12 PM.', status: 'DELIVERED', timestamp: hoursAgo(18, 48) },
  { id: 's4', alert_id: makeAlertId(39), recipient: '+91-9876540001', content: 'TerraGuard ALERT — Mining detected at Palar River Km 12.7. Confidence: 93%. GPS: maps.google.com/?q=12.9165,79.1325. Time: 01:58 AM.', status: 'FAILED', timestamp: hoursAgo(31, 2) },
];

const SEED_CUSTODY: CustodyEntry[] = [
  { id: 'c1', alert_id: makeAlertId(42), action: 'ALERT_TRIGGERED', actor_role: 'system', actor_name: 'TerraGuard AI', timestamp: hoursAgo(9, 26), details: 'Confidence: 87%, Buzzer activated' },
  { id: 'c2', alert_id: makeAlertId(42), action: 'SMS_DISPATCHED', actor_role: 'system', actor_name: 'TerraGuard AI', timestamp: hoursAgo(9, 26), details: '2 recipients notified' },
  { id: 'c3', alert_id: makeAlertId(42), action: 'ALERT_ACKNOWLEDGED', actor_role: 'officer', actor_name: 'Officer Ramesh K.', timestamp: hoursAgo(9, 5), details: 'Field note added' },
  { id: 'c4', alert_id: makeAlertId(42), action: 'POLICE_VIEWED', actor_role: 'police', actor_name: 'SI Arjun Prasad', timestamp: hoursAgo(8, 58) },
  { id: 'c5', alert_id: makeAlertId(42), action: 'FIR_GENERATED', actor_role: 'police', actor_name: 'SI Arjun Prasad', timestamp: hoursAgo(8, 45), details: 'FIR: TN/MET/2025/0312' },
  { id: 'c6', alert_id: makeAlertId(42), action: 'ALERT_RESOLVED', actor_role: 'officer', actor_name: 'Officer Ramesh K.', timestamp: hoursAgo(8, 50), details: 'Patrol dispatched, tyre tracks found.' },
  { id: 'c7', alert_id: makeAlertId(42), action: 'FIR_FILED', actor_role: 'police', actor_name: 'SI Arjun Prasad', timestamp: hoursAgo(8, 44) },
  { id: 'c8', alert_id: makeAlertId(42), action: 'EVIDENCE_LOCKED', actor_role: 'system', actor_name: 'TerraGuard AI', timestamp: hoursAgo(8, 40), details: 'Chain of custody sealed' },
];

const SEED_NODES: NodeInfo[] = [
  { id: 'terraguard_node_01', label: 'Node 01', location: 'Cauvery – Mettur', lat: 11.1271, lng: 78.6569, last_seen: hoursAgo(0), uptime_ms: 84200000, rssi: -67, free_heap: 214000, satellites: 7, status: 'ONLINE' },
  { id: 'terraguard_node_02', label: 'Node 02', location: 'Cauvery – Bhavani', lat: 11.4485, lng: 77.6240, last_seen: hoursAgo(0), uptime_ms: 67100000, rssi: -72, free_heap: 198000, satellites: 6, status: 'ONLINE' },
  { id: 'terraguard_node_03', label: 'Node 03', location: 'Palar – Vellore', lat: 12.9165, lng: 79.1325, last_seen: hoursAgo(1, 12), uptime_ms: 31000000, rssi: -84, free_heap: 156000, satellites: 5, status: 'DEGRADED' },
];

// ─── Store Hook ───────────────────────────────────────────────────────────────

export function useAppStore() {
  const [alerts, setAlerts] = useState<Alert[]>(SEED_ALERTS);
  const [firs, setFirs] = useState<FIR[]>(SEED_FIRS);
  const [messages, setMessages] = useState<Message[]>(SEED_MESSAGES);
  const [smsLog, setSmsLog] = useState<SMSEntry[]>(SEED_SMS);
  const [custody, setCustody] = useState<CustodyEntry[]>(SEED_CUSTODY);
  const [nodes] = useState<NodeInfo[]>(SEED_NODES);

  const addCustody = useCallback((entry: Omit<CustodyEntry, 'id'>) => {
    setCustody(prev => [...prev, { ...entry, id: `c${Date.now()}` }]);
  }, []);

  // Acknowledge alert
  const acknowledgeAlert = useCallback((alertId: string, officerName: string) => {
    const now = new Date().toISOString();
    setAlerts(prev => prev.map(a => a.id === alertId
      ? { ...a, status: 'ACKNOWLEDGED', acknowledged_by: officerName, acknowledged_at: now }
      : a));
    addCustody({ alert_id: alertId, action: 'ALERT_ACKNOWLEDGED', actor_role: 'officer', actor_name: officerName, timestamp: now });
  }, [addCustody]);

  // Resolve alert
  const resolveAlert = useCallback((alertId: string, officerName: string, note: string) => {
    const now = new Date().toISOString();
    setAlerts(prev => prev.map(a => a.id === alertId
      ? { ...a, status: 'RESOLVED', resolved_by: officerName, resolved_at: now, resolve_note: note }
      : a));
    addCustody({ alert_id: alertId, action: 'ALERT_RESOLVED', actor_role: 'officer', actor_name: officerName, timestamp: now, details: note });
  }, [addCustody]);

  // Add officer note
  const addOfficerNote = useCallback((alertId: string, note: string) => {
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, officer_note: note } : a));
  }, []);

  // Mark police responded
  const markResponded = useCallback((alertId: string, officerName: string) => {
    const now = new Date().toISOString();
    addCustody({ alert_id: alertId, action: 'POLICE_RESPONDED', actor_role: 'police', actor_name: officerName, timestamp: now });
  }, [addCustody]);

  // Generate FIR from alert
  const generateFIR = useCallback((alertId: string, officerName: string, station: string, notes: string, location: string): FIR => {
    const alert = SEED_ALERTS.find(a => a.id === alertId)!;
    const firNum = 300 + firs.length + 1;
    const newFIR: FIR = {
      id: makeFIRId(station, firNum),
      alert_id: alertId,
      incident_time: alert?.timestamp || new Date().toISOString(),
      incident_location: location,
      nature_of_offence: 'Illegal Sand Mining under MM(DR) Act 1957',
      evidence_ref: alertId,
      sensor_summary: `Magnitude: ${alert?.sensor_snapshot.magnitude}g, Motion: ${alert?.sensor_snapshot.pir_status ? 'YES' : 'NO'}, Distance: ${alert?.sensor_snapshot.distance_cm?.toFixed(0)}cm`,
      confidence: alert?.confidence || 0,
      reporting_officer: officerName,
      station,
      additional_notes: notes,
      status: 'DRAFT',
      created_at: new Date().toISOString(),
    };
    setFirs(prev => [newFIR, ...prev]);
    addCustody({ alert_id: alertId, action: 'FIR_GENERATED', actor_role: 'police', actor_name: officerName, timestamp: new Date().toISOString(), details: `FIR: ${newFIR.id}` });
    return newFIR;
  }, [firs.length, addCustody]);

  // File FIR
  const fileFIR = useCallback((firId: string) => {
    const now = new Date().toISOString();
    setFirs(prev => prev.map(f => f.id === firId ? { ...f, status: 'FILED', filed_at: now } : f));
  }, []);

  // Send message
  const sendMessage = useCallback((role: 'officer' | 'police', name: string, text: string, alertId?: string) => {
    const msg: Message = { id: `m${Date.now()}`, author_role: role, author_name: name, text, alert_id: alertId, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, msg]);
  }, []);

  // Simulate incoming live alert
  const injectLiveAlert = useCallback((alert: Alert) => {
    setAlerts(prev => [alert, ...prev]);
    addCustody({ alert_id: alert.id, action: 'ALERT_TRIGGERED', actor_role: 'system', actor_name: 'TerraGuard AI', timestamp: alert.timestamp, details: `Confidence: ${alert.confidence}%, Buzzer activated` });
    // Auto SMS for HIGH/CRITICAL
    if (alert.risk_level === 'HIGH' || alert.risk_level === 'CRITICAL') {
      const sms: SMSEntry = {
        id: `s${Date.now()}`,
        alert_id: alert.id,
        recipient: '+91-9876540001',
        content: `TerraGuard ALERT — Mining detected at ${alert.location_name}. Confidence: ${alert.confidence}%. GPS: maps.google.com/?q=${alert.lat},${alert.lng}.`,
        status: 'DELIVERED',
        timestamp: alert.timestamp,
      };
      setSmsLog(prev => [sms, ...prev]);
    }
  }, [addCustody]);

  return {
    alerts, firs, messages, smsLog, custody, nodes,
    acknowledgeAlert, resolveAlert, addOfficerNote,
    markResponded, generateFIR, fileFIR, sendMessage, injectLiveAlert,
  };
}
