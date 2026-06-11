"""Default ArduPilot VTOL parameter set (subset of MissionPlanner's Full Param List)."""

ARDUPILOT_PARAMS = [
    # Arming & failsafe
    {"name": "ARMING_CHECK",     "value": 1,     "default": 1,    "type": "int",   "units": "bitmask", "group": "ARMING",     "desc": "Pre-arm safety checks bitmask"},
    {"name": "ARMING_REQUIRE",   "value": 1,     "default": 1,    "type": "int",   "units": "",        "group": "ARMING",     "desc": "Require arming before throttle"},
    {"name": "DISARM_DELAY",     "value": 10,    "default": 10,   "type": "int",   "units": "s",       "group": "ARMING",     "desc": "Auto-disarm delay after landing"},

    # Battery
    {"name": "BATT_CAPACITY",    "value": 22000, "default": 22000,"type": "int",   "units": "mAh",     "group": "BATT",       "desc": "Battery capacity"},
    {"name": "BATT_LOW_VOLT",    "value": 21.6,  "default": 21.6, "type": "float", "units": "V",       "group": "BATT",       "desc": "Low-battery voltage threshold"},
    {"name": "BATT_CRT_VOLT",    "value": 20.4,  "default": 20.4, "type": "float", "units": "V",       "group": "BATT",       "desc": "Critical-battery voltage"},
    {"name": "BATT_FS_LOW_ACT",  "value": 2,     "default": 2,    "type": "int",   "units": "enum",    "group": "BATT",       "desc": "Action on low battery (1=Land 2=RTL 3=SmartRTL)"},
    {"name": "BATT_FS_CRT_ACT",  "value": 1,     "default": 1,    "type": "int",   "units": "enum",    "group": "BATT",       "desc": "Action on critical battery"},

    # GCS / Datalink failsafe
    {"name": "FS_GCS_ENABLE",    "value": 1,     "default": 1,    "type": "int",   "units": "",        "group": "FS",         "desc": "GCS failsafe enable"},
    {"name": "FS_LONG_TIMEOUT",  "value": 5,     "default": 5,    "type": "int",   "units": "s",       "group": "FS",         "desc": "Long GCS-link timeout"},
    {"name": "FS_SHORT_ACTN",    "value": 0,     "default": 0,    "type": "int",   "units": "enum",    "group": "FS",         "desc": "Short failsafe action"},
    {"name": "FS_LONG_ACTN",     "value": 1,     "default": 1,    "type": "int",   "units": "enum",    "group": "FS",         "desc": "Long failsafe action (1=RTL)"},
    {"name": "THR_FAILSAFE",     "value": 1,     "default": 1,    "type": "int",   "units": "",        "group": "FS",         "desc": "Throttle failsafe enable"},

    # Geofence
    {"name": "FENCE_ENABLE",     "value": 1,     "default": 0,    "type": "int",   "units": "",        "group": "FENCE",      "desc": "Geofence enable"},
    {"name": "FENCE_TYPE",       "value": 7,     "default": 7,    "type": "int",   "units": "bitmask", "group": "FENCE",      "desc": "Alt+Circle+Polygon"},
    {"name": "FENCE_ACTION",     "value": 1,     "default": 1,    "type": "int",   "units": "enum",    "group": "FENCE",      "desc": "Breach action (1=RTL)"},
    {"name": "FENCE_ALT_MAX",    "value": 200,   "default": 100,  "type": "int",   "units": "m",       "group": "FENCE",      "desc": "Altitude ceiling"},
    {"name": "FENCE_RADIUS",     "value": 1000,  "default": 300,  "type": "float", "units": "m",       "group": "FENCE",      "desc": "Circular fence radius"},

    # ESC / Motor mixing
    {"name": "MOT_PWM_TYPE",     "value": 6,     "default": 0,    "type": "int",   "units": "enum",    "group": "MOT",        "desc": "0=Normal 6=DShot600"},
    {"name": "MOT_SPIN_ARM",     "value": 0.10,  "default": 0.10, "type": "float", "units": "[0-1]",   "group": "MOT",        "desc": "Motor spin on arm"},
    {"name": "MOT_SPIN_MIN",     "value": 0.15,  "default": 0.15, "type": "float", "units": "[0-1]",   "group": "MOT",        "desc": "Minimum motor output"},
    {"name": "MOT_SPIN_MAX",     "value": 0.95,  "default": 0.95, "type": "float", "units": "[0-1]",   "group": "MOT",        "desc": "Maximum motor output"},

    # VTOL transition (Q-series)
    {"name": "Q_ENABLE",         "value": 1,     "default": 0,    "type": "int",   "units": "",        "group": "Q",          "desc": "Enable VTOL operation"},
    {"name": "Q_TRANSITION_MS",  "value": 5000,  "default": 5000, "type": "int",   "units": "ms",      "group": "Q",          "desc": "Transition timeout"},
    {"name": "Q_ASSIST_SPEED",   "value": 12,    "default": 0,    "type": "float", "units": "m/s",     "group": "Q",          "desc": "Airspeed below which quad-assist activates"},
    {"name": "Q_RTL_ALT",        "value": 60,    "default": 30,   "type": "int",   "units": "m",       "group": "Q",          "desc": "QRTL altitude"},
    {"name": "Q_LAND_FINAL_ALT", "value": 6,     "default": 6,    "type": "float", "units": "m",       "group": "Q",          "desc": "Final descent altitude"},
    {"name": "Q_LAND_SPEED",     "value": 50,    "default": 50,   "type": "float", "units": "cm/s",    "group": "Q",          "desc": "Land descent speed"},

    # Attitude controller — VTOL (Q_A_*)
    {"name": "Q_A_RAT_RLL_P",    "value": 0.250, "default": 0.180,"type": "float", "units": "",        "group": "Q_A_RAT",    "desc": "Roll rate P gain"},
    {"name": "Q_A_RAT_RLL_I",    "value": 0.250, "default": 0.180,"type": "float", "units": "",        "group": "Q_A_RAT",    "desc": "Roll rate I gain"},
    {"name": "Q_A_RAT_RLL_D",    "value": 0.005, "default": 0.0036,"type":"float", "units": "",        "group": "Q_A_RAT",    "desc": "Roll rate D gain"},
    {"name": "Q_A_RAT_PIT_P",    "value": 0.250, "default": 0.180,"type": "float", "units": "",        "group": "Q_A_RAT",    "desc": "Pitch rate P gain"},
    {"name": "Q_A_RAT_PIT_I",    "value": 0.250, "default": 0.180,"type": "float", "units": "",        "group": "Q_A_RAT",    "desc": "Pitch rate I gain"},
    {"name": "Q_A_RAT_YAW_P",    "value": 0.180, "default": 0.180,"type": "float", "units": "",        "group": "Q_A_RAT",    "desc": "Yaw rate P gain"},

    # Position controller
    {"name": "Q_P_POSXY_P",      "value": 1.0,   "default": 1.0,  "type": "float", "units": "",        "group": "Q_P",        "desc": "XY position P gain"},
    {"name": "Q_P_VELXY_P",      "value": 2.0,   "default": 2.0,  "type": "float", "units": "",        "group": "Q_P",        "desc": "XY velocity P gain"},
    {"name": "Q_P_POSZ_P",       "value": 1.0,   "default": 1.0,  "type": "float", "units": "",        "group": "Q_P",        "desc": "Z position P gain"},

    # GPS
    {"name": "GPS_TYPE",         "value": 1,     "default": 1,    "type": "int",   "units": "enum",    "group": "GPS",        "desc": "GPS driver (1=AUTO 2=uBlox)"},
    {"name": "GPS_NAVFILTER",    "value": 8,     "default": 8,    "type": "int",   "units": "enum",    "group": "GPS",        "desc": "Nav filter (8=Airborne)"},
    {"name": "GPS_GNSS_MODE",    "value": 65,    "default": 65,   "type": "int",   "units": "bitmask", "group": "GPS",        "desc": "GNSS constellations"},

    # EKF
    {"name": "EK3_ENABLE",       "value": 1,     "default": 1,    "type": "int",   "units": "",        "group": "EK3",        "desc": "EKF3 enable"},
    {"name": "EK3_GPS_TYPE",     "value": 0,     "default": 0,    "type": "int",   "units": "enum",    "group": "EK3",        "desc": "GPS fusion mode"},
    {"name": "AHRS_EKF_TYPE",    "value": 3,     "default": 3,    "type": "int",   "units": "enum",    "group": "AHRS",       "desc": "Active EKF (3=EKF3)"},

    # Serial / MAVLink
    {"name": "SERIAL1_BAUD",     "value": 57,    "default": 57,   "type": "int",   "units": "*100",    "group": "SERIAL",     "desc": "Telemetry radio baud (×100)"},
    {"name": "SERIAL2_PROTOCOL", "value": 2,     "default": 2,    "type": "int",   "units": "enum",    "group": "SERIAL",     "desc": "TELEM2 = MAVLink2"},
    {"name": "SERIAL2_BAUD",     "value": 921,   "default": 57,   "type": "int",   "units": "*100",    "group": "SERIAL",     "desc": "Jetson UART baud"},

    # Mount (gimbal)
    {"name": "MNT1_TYPE",        "value": 8,     "default": 0,    "type": "int",   "units": "enum",    "group": "MNT",        "desc": "Gimbal type (8=SIYI)"},
    {"name": "MNT1_RC_RATE",     "value": 0,     "default": 0,    "type": "float", "units": "deg/s",   "group": "MNT",        "desc": "Stick rate"},

    # RT-DETR (custom — under SR0_*)
    {"name": "DETR_CONF_THR",    "value": 0.30,  "default": 0.30, "type": "float", "units": "[0-1]",   "group": "DETR",       "desc": "RT-DETR confidence threshold"},
    {"name": "DETR_IOU_THR",     "value": 0.45,  "default": 0.45, "type": "float", "units": "[0-1]",   "group": "DETR",       "desc": "NMS IoU threshold"},
    {"name": "DETR_MAX_OBJ",     "value": 20,    "default": 20,   "type": "int",   "units": "",        "group": "DETR",       "desc": "Max detections per frame"},
]
