export type DeviceId = 'uplink' | 'core' | 'kiosk' | 'radio' | 'gauge' | 'buoy';
export type LinkState = 'up' | 'isolated' | 'down';
export interface Device {
  id: DeviceId;
  label: string;
  parent?: DeviceId;
  role: string;
  x: number;
  y: number;
  endpoint?: boolean;
}
export const devices: readonly Device[] = [
  {
    id: 'uplink',
    label: 'Uplink',
    role: 'Connects the harbour network to the monitoring station.',
    x: 50,
    y: 10,
  },
  {
    id: 'core',
    label: 'Switch',
    parent: 'uplink',
    role: 'Forwards messages between the kiosk, radio and uplink.',
    x: 50,
    y: 35,
  },
  {
    id: 'kiosk',
    label: 'Kiosk',
    parent: 'core',
    role: 'A wired terminal on the pier.',
    x: 20,
    y: 59,
    endpoint: true,
  },
  {
    id: 'radio',
    label: 'Radio',
    parent: 'core',
    role: 'Carries wireless measurements from two coastal sensors.',
    x: 72,
    y: 59,
  },
  {
    id: 'gauge',
    label: 'Tide gauge',
    parent: 'radio',
    role: 'Reports the water level at the pier.',
    x: 49,
    y: 87,
    endpoint: true,
  },
  {
    id: 'buoy',
    label: 'Buoy',
    parent: 'radio',
    role: 'Reports offshore wave observations.',
    x: 86,
    y: 87,
    endpoint: true,
  },
];
export function networkStates(fault: DeviceId | null): Record<DeviceId, LinkState> {
  const states = {} as Record<DeviceId, LinkState>;
  for (const d of devices) {
    if (d.id === fault) states[d.id] = 'down';
    else if (d.parent && states[d.parent] !== 'up') states[d.id] = 'isolated';
    else states[d.id] = 'up';
  }
  return states;
}
