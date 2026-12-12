import cv2
import mediapipe as mp
import threading
import time

from flask import Flask, render_template, jsonify

# ==========================================
# FLASK CONFIGURATION
# ==========================================

app = Flask(__name__)

# ==========================================
# CAMERA AND GESTURE VARIABLES
# ==========================================

camera = None
camera_lock = threading.Lock()

running = True

gesture_data = {
    "walk": False,
    "jump": False,
    "label": "Menunggu tangan..."
}

# ==========================================
# MEDIAPIPE CONFIGURATION
# ==========================================

mp_hands = mp.solutions.hands
mp_draw = mp.solutions.drawing_utils


# ==========================================
# HAND GESTURE DETECTION
# ==========================================

def detect_gesture(hand_landmarks):

    lm = hand_landmarks.landmark

    # Detect finger positions
    index_up = lm[8].y < lm[6].y
    middle_up = lm[12].y < lm[10].y
    ring_up = lm[16].y < lm[14].y
    pinky_up = lm[20].y < lm[18].y

    # INDEX FINGER ONLY = JUMP
    if (
        index_up
        and not middle_up
        and not ring_up
        and not pinky_up
    ):
        return "jump"

    # CLOSED FIST = WALK
    if (
        not index_up
        and not middle_up
        and not ring_up
        and not pinky_up
    ):
        return "walk"

    # OTHER GESTURES = STOP
    return "stop"


# ==========================================
# CAMERA LOOP
# ==========================================

def camera_loop():

    global camera
    global running

    # Open laptop camera using DirectShow
    camera = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    if not camera.isOpened():

        with camera_lock:
            gesture_data["walk"] = False
            gesture_data["jump"] = False
            gesture_data["label"] = "Kamera tidak ditemukan"

        print("ERROR: Kamera tidak ditemukan!")

        return

    print("Kamera berhasil dibuka!")

    # Camera resolution
    camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)

    # MediaPipe detects maximum two hands
    with mp_hands.Hands(

        static_image_mode=False,

        max_num_hands=2,

        model_complexity=1,

        min_detection_confidence=0.45,
        min_tracking_confidence=0.45
    ) as hands:

        while running:

            success, frame = camera.read()

            if not success:

                print("Gagal membaca gambar kamera")

                time.sleep(0.05)

                continue

            # Mirror camera
            frame = cv2.flip(frame, 1)

            # Convert BGR to RGB
            rgb_frame = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            # Process hands
            results = hands.process(rgb_frame)

            walk_active = False
            jump_active = False

            hand_count = 0

            # ==================================
            # PROCESS BOTH HANDS
            # ==================================

            if results.multi_hand_landmarks:

                hand_count = len(
                    results.multi_hand_landmarks
                )

                for hand_landmarks in results.multi_hand_landmarks:

                    gesture = detect_gesture(
                        hand_landmarks
                    )

                    # FIST = WALK
                    if gesture == "walk":

                        walk_active = True

                    # INDEX = JUMP
                    elif gesture == "jump":

                        jump_active = True

                    # Draw hand landmarks
                    mp_draw.draw_landmarks(
                        frame,
                        hand_landmarks,
                        mp_hands.HAND_CONNECTIONS
                    )

            # ==================================
            # CREATE STATUS LABEL
            # ==================================

            if walk_active and jump_active:

                label = "JALAN + LOMPAT"

            elif walk_active:

                label = "KEPAL: JALAN"

            elif jump_active:

                label = "TELUNJUK: LOMPAT"

            elif hand_count > 0:

                label = "TANGAN TERDETEKSI: DIAM"

            else:

                label = "TANGAN TIDAK TERDETEKSI"

            # ==================================
            # UPDATE GAME DATA
            # ==================================

            with camera_lock:

                gesture_data["walk"] = walk_active

                gesture_data["jump"] = jump_active

                gesture_data["label"] = label

            # ==================================
            # CAMERA PREVIEW WINDOW
            # ==================================

            cv2.putText(
                frame,
                label,
                (15, 35),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                f"Hands detected: {hand_count}",
                (15, 70),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 255, 0),
                2
            )

            # Show camera preview
            cv2.imshow(
                "Turtle Adventure - Hand Detection",
                frame
            )

            # Press Q to close preview
            if cv2.waitKey(1) & 0xFF == ord("q"):

                break

    # ==========================================
    # RELEASE CAMERA
    # ==========================================

    if camera is not None:

        camera.release()

    cv2.destroyAllWindows()

    print("Kamera ditutup.")


# ==========================================
# HOME PAGE
# ==========================================

@app.route("/")
def home():

    return render_template("index.html")


# ==========================================
# GESTURE API
# ==========================================

@app.route("/gesture")
def get_gesture():

    with camera_lock:

        return jsonify(
            gesture_data.copy()
        )


# ==========================================
# CAMERA STATUS API
# ==========================================

@app.route("/camera-status")
def camera_status():

    with camera_lock:

        return jsonify({
            "connected": (
                camera is not None
                and camera.isOpened()
            ),

            "walk": gesture_data["walk"],

            "jump": gesture_data["jump"],

            "label": gesture_data["label"]
        })


# ==========================================
# START APPLICATION
# ==========================================

if __name__ == "__main__":

    camera_thread = threading.Thread(

        target=camera_loop,

        daemon=True

    )

    camera_thread.start()

    try:

        print("--------------------------------")
        print("      TURTLE ADVENTURE")
        print("--------------------------------")
        print("Game: http://127.0.0.1:5000")
        print("Camera: DirectShow")
        print("Hand Detection: Maximum 2")
        print("--------------------------------")

        app.run(

            host="127.0.0.1",

            port=5000,

            debug=False,

            threaded=True

        )

    except KeyboardInterrupt:

        print("Program dihentikan.")

    finally:

        running = False

        if camera is not None:

            camera.release()

        cv2.destroyAllWindows()