// Pin Definitions
const int BUTTON_PIN = 7; // Button on GP7
const int LED_PIN = 5;    // LED on GP5

// State Definitions
enum WandState {
  STATE_OFF,
  STATE_SLOW_PULSE,
  STATE_FAST_BLINK
};

WandState currentState = STATE_OFF;

// Timing variables
unsigned long previousMillis = 0;
unsigned long fastBlinkStartMillis = 0;
const unsigned long FAST_BLINK_DURATION = 3000; // 3 seconds in milliseconds

// Variables for fading logic (Slow Pulse)
int brightness = 0;
int fadeAmount = 5;    
int pulseSpeed = 15;   // Faster slow pulse

// Variables for blinking logic (Fast Blink)
bool ledState = LOW;
const unsigned long BLINK_INTERVAL = 100; // Toggle every 100ms for rapid blinking

// Button state tracking
int lastButtonState = HIGH; 

void setup() {
  Serial.begin(115200);
  
  while (!Serial && millis() < 3000) {
    delay(10);
  }
  
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  analogWrite(LED_PIN, 0); // Start off
  
  Serial.println("RP2040 Zero Wand Ready. Send 'light' to begin.");
}

void loop() {
  unsigned long currentMillis = millis();

  // 1. Check Serial Input
  if (Serial.available() > 0) {
    String input = Serial.readStringUntil('\n');
    input.trim();
    
    if (input.equalsIgnoreCase("light")) {
      if (currentState == STATE_OFF) {
        currentState = STATE_SLOW_PULSE;
        brightness = 0;
        fadeAmount = 5;
        Serial.println("Starting slow pulse...");
      }
    }
  }

  // 2. Read Button Input
  int currentButtonState = digitalRead(BUTTON_PIN);

  // Detect button press (transition from HIGH to LOW)
  if (currentButtonState == LOW && lastButtonState == HIGH) {
    // Only respond to button presses if we are currently in the slow pulse state
    if (currentState == STATE_SLOW_PULSE) {
      currentState = STATE_FAST_BLINK;
      fastBlinkStartMillis = currentMillis; // Start 3-second timer
      previousMillis = currentMillis;       // Reset blink timer
      ledState = HIGH;
      digitalWrite(LED_PIN, ledState);      // Turn on instantly
      Serial.println("SPELL_START - Rapid Blinking!");
    }
    delay(50); // Simple debounce
  }
  lastButtonState = currentButtonState;

  // 3. State Machine & LED Control
  switch (currentState) {
    case STATE_OFF:
      analogWrite(LED_PIN, 0); // Keep LED completely off
      break;

    case STATE_SLOW_PULSE:
      // Non-blocking fading
      if (currentMillis - previousMillis >= pulseSpeed) {
        previousMillis = currentMillis;
        updatePulse();
      }
      break;

    case STATE_FAST_BLINK:
      // Handle rapid on/off blinking
      if (currentMillis - previousMillis >= BLINK_INTERVAL) {
        previousMillis = currentMillis;
        ledState = !ledState; // Toggle LED state
        digitalWrite(LED_PIN, ledState);
      }

      // Check if 3 seconds have passed
      if (currentMillis - fastBlinkStartMillis >= FAST_BLINK_DURATION) {
        currentState = STATE_OFF;   // Return to completely off
        digitalWrite(LED_PIN, LOW); // Ensure LED is turned off
        Serial.println("ult");      // Signal return to passive state
      }
      break;
  }
}

// Helper function to calculate the fading brightness for slow pulse
void updatePulse() {
  brightness = brightness + fadeAmount;

  // Reverse the direction of the fading at the limits
  if (brightness <= 0 || brightness >= 255) {
    fadeAmount = -fadeAmount;
  }
  
  brightness = constrain(brightness, 0, 255);
  analogWrite(LED_PIN, brightness);
}