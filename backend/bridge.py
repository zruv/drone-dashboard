import time
import threading
import asyncio
import socketio
import math
from fastapi import FastAPI
from pymavlink import mavutil
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Initialize Socket.io and FastAPI
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

# Global state for telemetry
telemetry_data = {
    "connected": False,
    "battery_voltage": 0,
    "battery_remaining": 0,
    "battery_current": 0,
    "battery_consumed": 0,
    "lat": 0,
    "lon": 0,
    "alt": 0,
    "relative_alt": 0,
    "heading": 0,
    "airspeed": 0,
    "groundspeed": 0,
    "roll": 0,
    "pitch": 0,
    "yaw": 0,
    "mode": "UNKNOWN",
    "gps_sats": 0,
    "gps_fix": 0,
    "gps_hdop": 99.9,
    "vib_x": 0,
    "vib_y": 0,
    "vib_z": 0,
    "rssi": 0,
    "remrssi": 0,
    "noise": 0,
    "wp_dist": 0,
    "home_dist": 0,
    "wind_spd": 0,
    "wind_dir": 0,
    "boot_time": time.time()
}

home_lat = None
home_lon = None

def get_distance_metres(lat1, lon1, lat2, lon2):
    dlat = math.radians(lat2 - lat1)
    dlong = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlong/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return 6371000 * c

def mavlink_loop(loop):
    global telemetry_data, home_lat, home_lon
    try:
        connection = mavutil.mavlink_connection('udp:127.0.0.1:14550')
        print("Waiting for MAVLink heartbeat...")
        connection.wait_heartbeat()
        print("Heartbeat received!")
        telemetry_data["connected"] = True

        while True:
            msg = connection.recv_match(blocking=True)
            if not msg:
                continue

            msg_type = msg.get_type()

            if msg_type == 'HEARTBEAT':
                new_mode = mavutil.mode_string_v10(msg)
                if telemetry_data["mode"] != new_mode:
                    telemetry_data["mode"] = new_mode
                    asyncio.run_coroutine_threadsafe(sio.emit('telemetry_update', telemetry_data), loop)
                telemetry_data["connected"] = True
            
            elif msg_type == 'SYS_STATUS':
                telemetry_data["battery_voltage"] = msg.voltage_battery / 1000.0
                telemetry_data["battery_remaining"] = msg.battery_remaining
                telemetry_data["battery_current"] = msg.current_battery / 100.0

            elif msg_type == 'GPS_RAW_INT':
                telemetry_data["gps_sats"] = msg.satellites_visible
                telemetry_data["gps_fix"] = msg.fix_type
                telemetry_data["gps_hdop"] = msg.eph / 100.0

            elif msg_type == 'RADIO_STATUS':
                telemetry_data["rssi"] = msg.rssi
                telemetry_data["remrssi"] = msg.remrssi
                telemetry_data["noise"] = msg.noise

            elif msg_type == 'NAV_CONTROLLER_OUTPUT':
                telemetry_data["wp_dist"] = msg.wp_dist

            elif msg_type == 'WIND':
                telemetry_data["wind_spd"] = msg.speed
                telemetry_data["wind_dir"] = msg.direction

            elif msg_type == 'HOME_POSITION':
                home_lat = msg.latitude / 1e7
                home_lon = msg.longitude / 1e7

            elif msg_type == 'GLOBAL_POSITION_INT':
                telemetry_data["lat"] = msg.lat / 1e7
                telemetry_data["lon"] = msg.lon / 1e7
                telemetry_data["alt"] = msg.alt / 1000.0
                telemetry_data["relative_alt"] = msg.relative_alt / 1000.0
                telemetry_data["heading"] = msg.hdg / 100.0
                if home_lat is not None:
                    telemetry_data["home_dist"] = get_distance_metres(home_lat, home_lon, telemetry_data["lat"], telemetry_data["lon"])

            elif msg_type == 'ATTITUDE':
                telemetry_data["roll"] = msg.roll
                telemetry_data["pitch"] = msg.pitch
                telemetry_data["yaw"] = msg.yaw

            elif msg_type == 'VIBRATION':
                telemetry_data["vib_x"] = msg.vibration_x
                telemetry_data["vib_y"] = msg.vibration_y
                telemetry_data["vib_z"] = msg.vibration_z

    except Exception as e:
        print(f"MAVLink Connection Error: {e}")
        telemetry_data["connected"] = False

async def broadcast_telemetry():
    while True:
        await sio.emit('telemetry_update', telemetry_data)
        await asyncio.sleep(0.1)

@asynccontextmanager
async def lifespan(app: FastAPI):
    global main_loop
    main_loop = asyncio.get_event_loop()
    thread = threading.Thread(target=mavlink_loop, args=(main_loop,), daemon=True)
    thread.start()
    asyncio.create_task(broadcast_telemetry())
    yield

app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
socket_app = socketio.ASGIApp(sio, app)

if __name__ == "__main__":
    uvicorn.run(socket_app, host="0.0.0.0", port=8000)
