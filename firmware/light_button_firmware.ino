const int BUTTON_PIN = 7;
const int LED_PIN = 5;

enum WandState {
  STATE_OFF,
  STATE_SLOW_PULSE,
  STATE_FAST_BLINK
};

WandState currentState = STATE_OFF;

unsigned long previousMillis = 0;
unsigned long fastBlinkStartMillis = 0;
const unsigned long FAST_BLINK_DURATION = 3000;

int brightness = 0;
int fadeAmount = 5;    
int pulseSpeed = 15;

bool ledState = LOW;
const unsigned long BLINK_INTERVAL = 100;

int lastButtonState = HIGH; 

void setup() {
  Serial.begin(115200);
  
  while (!Serial && millis() < 3000) {
    delay(10);
  }
  
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  analogWrite(LED_PIN, 0); // Start off
  
  Serial.println("RP2040 Button Ready. Send 'light' to begin.");
}

void loop() {
  unsigned long currentMillis = millis();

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

  int currentButtonState = digitalRead(BUTTON_PIN);

  if (currentButtonState == LOW && lastButtonState == HIGH) {
    if (currentState == STATE_SLOW_PULSE) {
      currentState = STATE_FAST_BLINK;
      fastBlinkStartMillis = currentMillis;
      previousMillis = currentMillis; // Reset blink timer
      ledState = HIGH;
      digitalWrite(LED_PIN, ledState); // Turn on instantly
      Serial.println("SPELL_START - Rapid Blinking!");
    }
    delay(50); //debounce
  }
  lastButtonState = currentButtonState;

  switch (currentState) {
    case STATE_OFF:
      analogWrite(LED_PIN, 0);
      break;

    case STATE_SLOW_PULSE:
      // non-blocking fading
      if (currentMillis - previousMillis >= pulseSpeed) {
        previousMillis = currentMillis;
        updatePulse();
      }
      break;

    case STATE_FAST_BLINK:
      if (currentMillis - previousMillis >= BLINK_INTERVAL) {
        previousMillis = currentMillis;
        ledState = !ledState;
        digitalWrite(LED_PIN, ledState);
      }

      if (currentMillis - fastBlinkStartMillis >= FAST_BLINK_DURATION) {
        currentState = STATE_OFF; 
        digitalWrite(LED_PIN, LOW);
      }
      break;
  }
}

void updatePulse() {
  brightness = brightness + fadeAmount;

  if (brightness <= 0 || brightness >= 255) {
    fadeAmount = -fadeAmount;
  }
  
  brightness = constrain(brightness, 0, 255);
  analogWrite(LED_PIN, brightness);
}
