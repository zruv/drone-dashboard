import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { 
  Terminal, 
  Activity, 
  Map as MapIcon, 
  Zap,
  Radio,
  Wind,
  Navigation,
  ShieldAlert,
  Wifi,
  Target,
  Home
} from 'lucide-react';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet icons
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const socket = io('http://localhost:8000');

interface Telemetry {
  connected: boolean;
  battery_voltage: number;
  battery_remaining: number;
  battery_current: number;
  battery_consumed: number;
  lat: number;
  lon: number;
  alt: number;
  relative_alt: number;
  heading: number;
  airspeed: number;
  groundspeed: number;
  roll: number;
  pitch: number;
  yaw: number;
  mode: string;
  gps_sats: number;
  gps_fix: number;
  gps_hdop: number;
  vib_x: number;
  vib_y: number;
  vib_z: number;
  rssi: number;
  remrssi: number;
  noise: number;
  wp_dist: number;
  home_dist: number;
  wind_spd: number;
  wind_dir: number;
}

const TerminalWindow = ({ title, icon: Icon, children, className = "", color = "zinc" }: any) => {
  const dotColor = {
    red: "bg-t-red",
    amber: "bg-t-amber",
    emerald: "bg-t-emerald",
    cyan: "bg-t-cyan",
    zinc: "bg-zinc-600"
  }[color as keyof typeof dotColor] || "bg-zinc-600";

  return (
    <div className={`terminal-window ${className}`}>
      <div className="terminal-header">
        <div className="flex items-center gap-3">
          <Icon className={`w-4 h-4 text-t-${color}`} />
          <span className="text-[10px] font-bold tracking-[0.1em] text-zinc-400 font-mono">{title}</span>
        </div>
        <div className="flex gap-1.5 items-center">
          <div className="w-2 h-2 rounded-full bg-zinc-700"></div>
          <div className="w-2 h-2 rounded-full bg-zinc-700"></div>
          <div className={`w-2 h-2 rounded-full ${dotColor} opacity-80 shadow-[0_0_5px_rgba(0,0,0,0.5)]`}></div>
        </div>
      </div>
      <div className="terminal-content flex-grow">
        {children}
      </div>
    </div>
  );
};

function SetViewOnClick({ coords }: { coords: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(coords, map.getZoom());
  }, [coords]);
  return null;
}

const App: React.FC = () => {
  const [data, setData] = useState<Telemetry | null>(null);

  useEffect(() => {
    socket.on('telemetry_update', (update: Telemetry) => {
      setData(update);
    });
    return () => {
      socket.off('telemetry_update');
    };
  }, []);

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#1a1a1a] font-mono p-12 text-[#00ff00]">
        <div className="max-w-xl w-full terminal-window">
          <div className="terminal-header"><span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono text-center w-full">subzero_bootloader_v1.2</span></div>
          <div className="terminal-content text-emerald-400 text-lg leading-relaxed">
            <p className="mb-2 opacity-50">$ establishing secure mavlink tunnel...</p>
            <p className="mb-2">$ mounting remote_file_system /dev/radio0...</p>
            <div className="flex items-center gap-4 mt-8">
              <div className="w-4 h-4 bg-emerald-500 animate-ping"></div>
              <p className="animate-pulse tracking-[0.4em] font-black uppercase text-xl">Uplink Pending...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const mapCenter: [number, number] = [data.lat, data.lon];
  const gpsFixString = ["NO_FIX", "NO_FIX", "2D_FIX", "3D_FIX", "DGPS", "RTK_FLT", "RTK_FIX"][data.gps_fix] || "UNKNOWN";

  return (
    <div className="h-screen bg-[#1a1a1a] p-4 flex flex-col gap-4 text-zinc-300">
      
      {/* Top Bar */}
      <header className="flex justify-between items-center bg-black/60 p-4 border border-zinc-800 rounded-sm flex-shrink-0">
        <div className="flex items-center gap-6">
          <div className="text-xl font-bold px-4 py-1 bg-t-red text-black tracking-tighter italic">sub-zero v1.2</div>
          <div className="text-[10px] opacity-40 tracking-[0.2em] font-bold uppercase">protocol: mavlink_v2.0</div>
        </div>
        <div className="flex gap-12 text-xs font-bold uppercase tracking-[0.2em]">
          <div className="flex gap-3 items-center">
            <span className="opacity-30">mode:</span>
            <span className="text-t-red italic text-base tracking-widest">{data.mode}</span>
          </div>
          <div className="flex gap-3 items-center">
            <span className="opacity-30">uplink:</span>
            <span className={data.connected ? 'link-ok text-sm' : 'link-lost text-sm'}>
              {data.connected ? 'ACTIVE' : 'LOST'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex-grow grid grid-cols-12 grid-rows-6 gap-4 overflow-hidden">
        
        {/* Terminal: Power cells */}
        <TerminalWindow title="zeus@subzero:~/power" icon={Zap} color="amber" className="col-span-3 row-span-2">
          <div className="grid grid-cols-2 gap-4 h-full items-center">
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Battery</p>
              <p className="text-4xl font-black text-t-amber tracking-tighter">{data.battery_remaining}%</p>
            </div>
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Voltage</p>
              <p className="text-2xl font-black text-white">{data.battery_voltage.toFixed(2)}V</p>
            </div>
          </div>
        </TerminalWindow>

        {/* Terminal: Radio Link */}
        <TerminalWindow title="zeus@subzero:~/radio_link" icon={Wifi} color="emerald" className="col-span-3 row-span-2">
           <div className="grid grid-cols-2 gap-4 h-full items-center">
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Local_RSSI</p>
              <p className="text-3xl font-black text-t-emerald tracking-tighter">{data.rssi}</p>
            </div>
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Remote_RSSI</p>
              <p className="text-3xl font-black text-t-emerald tracking-tighter">{data.remrssi}</p>
            </div>
          </div>
        </TerminalWindow>

        {/* Terminal: GPS Health */}
        <TerminalWindow title="zeus@subzero:~/gps_health" icon={Radio} color="emerald" className="col-span-3 row-span-2">
          <div className="grid grid-cols-2 gap-4 h-full items-center text-xs">
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Sats</p>
              <p className="text-4xl font-black text-t-emerald tracking-tighter">{data.gps_sats}</p>
            </div>
            <div>
              <p className="text-[9px] opacity-30 font-bold mb-1 uppercase tracking-widest">Fix</p>
              <p className="text-sm font-black text-t-emerald underline underline-offset-4 tracking-widest uppercase italic">{gpsFixString}</p>
              <p className="text-[9px] mt-2 opacity-30">HDOP: {data.gps_hdop.toFixed(2)}</p>
            </div>
          </div>
        </TerminalWindow>

        {/* Terminal: Sensor Health */}
        <TerminalWindow title="zeus@subzero:~/sensors" icon={ShieldAlert} color="red" className="col-span-3 row-span-2">
          <div className="space-y-2 text-[9px] font-bold h-full flex flex-col justify-center">
             <p className="opacity-30 uppercase tracking-[0.2em] text-zinc-500 mb-1">IMU Vibration</p>
             <div className="space-y-1.5">
                <div className="flex justify-between items-center gap-3">
                   <span className="shrink-0">X</span>
                   <div className="w-full h-1.5 bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden">
                      <motion.div animate={{ width: `${Math.min(data.vib_x * 2, 100)}%` }} className="h-full bg-t-red"></motion.div>
                   </div>
                </div>
                <div className="flex justify-between items-center gap-3">
                   <span className="shrink-0">Y</span>
                   <div className="w-full h-1.5 bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden">
                      <motion.div animate={{ width: `${Math.min(data.vib_y * 2, 100)}%` }} className="h-full bg-t-red"></motion.div>
                   </div>
                </div>
                <div className="flex justify-between items-center gap-3">
                   <span className="shrink-0">Z</span>
                   <div className="w-full h-1.5 bg-zinc-900 border border-zinc-800 rounded-full overflow-hidden">
                      <motion.div animate={{ width: `${Math.min(data.vib_z * 2, 100)}%` }} className="h-full bg-t-amber"></motion.div>
                   </div>
                </div>
             </div>
          </div>
        </TerminalWindow>

        {/* Tactical Map */}
        <TerminalWindow title="zeus@subzero:~/nav_map" icon={MapIcon} color="cyan" className="col-span-6 row-span-4">
          <div className="h-full w-full bg-black relative">
             <MapContainer center={mapCenter} zoom={15} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={mapCenter}></Marker>
                <SetViewOnClick coords={mapCenter} />
             </MapContainer>
             <div className="absolute top-4 right-4 z-[1000] space-y-3 pointer-events-none">
                <div className="bg-black/90 border border-zinc-800 p-3 text-[10px] shadow-2xl backdrop-blur-sm">
                   <p className="text-zinc-600 mb-1 font-bold uppercase tracking-[0.2em] font-mono">Location_Lock</p>
                   <p className="text-t-cyan font-black text-sm tracking-tighter">{data.lat.toFixed(6)}, {data.lon.toFixed(6)}</p>
                </div>
                <div className="bg-black/90 border border-zinc-800 p-3 text-[10px] shadow-2xl backdrop-blur-sm">
                   <p className="text-zinc-600 mb-1 font-bold uppercase tracking-[0.2em] font-mono">True_Heading</p>
                   <p className="text-t-red font-black text-base tracking-[0.2em]">{data.heading.toFixed(0)}° MAG</p>
                </div>
             </div>
          </div>
        </TerminalWindow>

        {/* Terminal: Navigation info */}
        <TerminalWindow title="zeus@subzero:~/mission" icon={Home} color="cyan" className="col-span-3 row-span-4">
           <div className="space-y-8 flex flex-col h-full py-4">
              <div className="border-l-2 border-t-cyan pl-4">
                <p className="text-[9px] opacity-30 font-bold uppercase mb-1">Home Distance</p>
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-black text-white tracking-tighter">{data.home_dist.toFixed(0)}</span>
                  <span className="text-[10px] pb-2 uppercase font-bold text-zinc-500">meters</span>
                </div>
              </div>
              <div className="border-l-2 border-zinc-800 pl-4">
                <p className="text-[9px] opacity-30 font-bold uppercase mb-1">WP Distance</p>
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-black text-t-cyan tracking-tighter">{data.wp_dist.toFixed(0)}</span>
                  <span className="text-[10px] pb-1.5 uppercase font-bold text-zinc-500">meters</span>
                </div>
              </div>
              <div className="border-l-2 border-zinc-800 pl-4">
                <p className="text-[9px] opacity-30 font-bold uppercase mb-1">Wind Speed</p>
                <div className="flex items-end gap-2">
                  <span className="text-3xl font-black text-t-amber tracking-tighter">{data.wind_spd.toFixed(1)}</span>
                  <span className="text-[10px] pb-1 uppercase font-bold text-zinc-500">m/s</span>
                </div>
              </div>
              <div className="mt-auto pt-4 flex gap-4 text-xs font-bold uppercase">
                 <div className="w-1/2 bg-zinc-900 p-2 text-center text-t-cyan">ALT: {data.relative_alt.toFixed(1)}m</div>
                 <div className="w-1/2 bg-zinc-900 p-2 text-center text-t-amber">GND: {data.groundspeed.toFixed(1)}m/s</div>
              </div>
           </div>
        </TerminalWindow>

        {/* Terminal: AHRS Visualizer */}
        <TerminalWindow title="zeus@subzero:~/ahrs_stream" icon={Activity} color="red" className="col-span-3 row-span-4">
          <div className="h-full flex flex-col justify-center items-center relative py-6">
            <motion.div animate={{ rotate: (data.roll * (180/Math.PI)) }} className="w-40 h-40 border-2 border-zinc-800 rounded-full flex items-center justify-center relative overflow-hidden shrink-0 shadow-[0_0_30px_rgba(244,63,94,0.1)]">
               <div className="w-full h-[2px] bg-t-red shadow-[0_0_15px_#f43f5e]"></div>
               <motion.div animate={{ y: data.pitch * 50 }} className="w-24 h-24 border-t-2 border-t-red/20 bg-t-red/5"></motion.div>
            </motion.div>
            <div className="mt-8 grid grid-cols-1 gap-2 w-full text-xs font-black tracking-widest uppercase">
              <div className="flex justify-between border-b border-zinc-800 pb-1">ROLL: <span className="text-t-red">{(data.roll * (180/Math.PI)).toFixed(1)}°</span></div>
              <div className="flex justify-between border-b border-zinc-800 pb-1">PTCH: <span className="text-t-red">{(data.pitch * (180/Math.PI)).toFixed(1)}°</span></div>
              <div className="flex justify-between opacity-30">YAW: <span>{(data.yaw * (180/Math.PI)).toFixed(1)}°</span></div>
            </div>
            <p className="mt-auto text-[9px] italic text-zinc-700 tracking-[0.2em]">$ tail -f /dev/imu0</p>
          </div>
        </TerminalWindow>

      </div>

      {/* Footer */}
      <footer className="bg-black/80 border-t border-zinc-800 p-2 px-8 flex justify-between items-center flex-shrink-0 text-[10px] font-black uppercase tracking-[0.3em]">
        <div className="flex gap-12 opacity-40">
           <p className="text-t-red italic tracking-[0.5em]">sub-zero_Tactical_v1.2</p>
           <p className="text-t-emerald font-bold">Encrypted_Uplink_Active</p>
           <p>PKT_LOSS: 0.0%</p>
        </div>
        <div className="flex items-center gap-6 text-zinc-600">
           <span className="tracking-tighter">{new Date().toISOString()}</span>
           <span className="bg-zinc-800 px-3 py-1 text-zinc-400 rounded-sm">KERNEL_1.2_STABLE</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
