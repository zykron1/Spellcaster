#include <Wire.h>

#define SDA_PIN 18
#define SCL_PIN 4 

class MPU9250 {
	public:
		static constexpr uint8_t DEFAULT_ADDR = 0x68;

		enum Register : uint8_t {
			WHO_AM_I = 0x75,
			PWR_MGMT_1 = 0x6B,
			SMPLRT_DIV = 0x19,
			CONFIG = 0x1A,
			GYRO_CONFIG = 0x1B,
			ACCEL_CONFIG = 0x1C,
			ACCEL_XOUT_H = 0x3B
		};

		struct SensorData {
			float ax, ay, az;
			float gx, gy, gz;
			float temp;
		};

		MPU9250(uint8_t address = DEFAULT_ADDR) : _addr(address) {}

		bool begin(int sdaPin, int sclPin, uint32_t clockSpeed = 100000) {
			Wire.begin(sdaPin, sclPin);
			Wire.setClock(clockSpeed);

			uint8_t who = readRegister(WHO_AM_I);
			Serial.print("WHO_AM_I = 0x");
			Serial.println(who, HEX);

			if (who == 0x71 || who == 0x70) {
				Serial.println("MPU9250 detected");
			} else if (who == 0x73) {
				Serial.println("MPU9255 detected");
			} else if (who == 0x68) {
				Serial.println("MPU6500/clone detected");
			} else {
				Serial.println("Unknown device signature!");
				return false;
			}

			writeRegister(PWR_MGMT_1, 0x00);
			delay(100);

			writeRegister(SMPLRT_DIV, 0x07);
			writeRegister(CONFIG, 0x06);

			writeRegister(GYRO_CONFIG, 0x00);
			writeRegister(ACCEL_CONFIG, 0x00);

			Serial.println("MPU Configuration complete");
			return true;
		}

		bool readSensor(SensorData &data) {
			uint8_t rawBuffer[14];
			readRegisters(ACCEL_XOUT_H, rawBuffer, 14);

			int16_t axRaw = (rawBuffer[0] << 8) | rawBuffer[1];
			int16_t ayRaw = (rawBuffer[2] << 8) | rawBuffer[3];
			int16_t azRaw = (rawBuffer[4] << 8) | rawBuffer[5];

			int16_t tempRaw = (rawBuffer[6] << 8) | rawBuffer[7];

			int16_t gxRaw = (rawBuffer[8] << 8) | rawBuffer[9];
			int16_t gyRaw = (rawBuffer[10] << 8) | rawBuffer[11];
			int16_t gzRaw = (rawBuffer[12] << 8) | rawBuffer[13];

			data.ax = axRaw / 16384.0f;
			data.ay = ayRaw / 16384.0f;
			data.az = azRaw / 16384.0f;

			data.gx = gxRaw / 131.0f;
			data.gy = gyRaw / 131.0f;
			data.gz = gzRaw / 131.0f;

			data.temp = (tempRaw / 333.87f) + 21.0f;

			return true;
		}

	private:
		uint8_t _addr;

		void writeRegister(uint8_t reg, uint8_t value) {
			Wire.beginTransmission(_addr);
			Wire.write(reg);
			Wire.write(value);
			uint8_t err = Wire.endTransmission();

			Serial.print("WRITE 0x");
			Serial.print(reg, HEX);
			Serial.print(" = 0x");
			Serial.print(value, HEX);
			Serial.print(" -> ");
			Serial.println(err == 0 ? "OK" : "FAIL");
		}

		uint8_t readRegister(uint8_t reg) {
			Wire.beginTransmission(_addr);
			Wire.write(reg);
			uint8_t err = Wire.endTransmission(false);

			if (err != 0) {
				Serial.print("Read error: ");
				Serial.println(err);
				return 0xFF;
			}

			Wire.requestFrom(_addr, (uint8_t)1);
			if (Wire.available()) {
				return Wire.read();
			}
			return 0xFF;
		}

		void readRegisters(uint8_t reg, uint8_t *buffer, uint8_t length) {
			Wire.beginTransmission(_addr);
			Wire.write(reg);
			Wire.endTransmission(false);

			Wire.requestFrom(_addr, length);
			for (int i = 0; i < length && Wire.available(); i++) {
				buffer[i] = Wire.read();
			}
		}
};

MPU9250 mpu;

float bias_gx = 0;
float bias_gy = 0;
float bias_gz = 0;

void calibrateGyro() {
	Serial.println("Keep wand STILL for calibration...");

	const int NUM_SAMPLES = 200;
	MPU9250::SensorData data;

	for (int i = 0; i < NUM_SAMPLES; i++) {
		mpu.readSensor(data);
		bias_gx += data.gx;
		bias_gy += data.gy;
		bias_gz += data.gz;
		delay(10); // 10ms * 200 = 2 seconds of calibration
	}

	// Average the readings
	bias_gx /= NUM_SAMPLES;
	bias_gy /= NUM_SAMPLES;
	bias_gz /= NUM_SAMPLES;

	Serial.println("Calibration complete!");
}

void setup() {
	Serial.begin(115200);
	delay(1000);

	Serial.println("\nInitializing MPU...");
	if (!mpu.begin(SDA_PIN, SCL_PIN)) {
		Serial.println("MPU initialization failed! Halting.");
		while (true); // Lock up if communication fails
	}
	calibrateGyro();
	Serial.println("Setup complete");
}

void loop() {
	static unsigned long lastGestureTime = 0;

	const float MIN_SWIPE_SPEED = 100.0;
	const float DOMINANCE_RATIO = 1.8;
	const unsigned long COOLDOWN = 600;

	MPU9250::SensorData data;

	if (mpu.readSensor(data)) {
		float gyroX = data.gx - bias_gx;
		float gyroY = data.gy - bias_gy;
		float gyroZ = data.gz - bias_gz;

		float vertSpeed = abs(gyroX);
		float rollSpeed = abs(gyroY);
		float horizSpeed = abs(gyroZ);

		if (millis() - lastGestureTime > COOLDOWN) {
			if (vertSpeed > MIN_SWIPE_SPEED ||
				horizSpeed > MIN_SWIPE_SPEED ||
				rollSpeed > MIN_SWIPE_SPEED) {

				if (rollSpeed > vertSpeed * DOMINANCE_RATIO &&
					rollSpeed > horizSpeed * DOMINANCE_RATIO) {

					if (gyroY > 0)
						Serial.println("ROLL_CW");
					else
						Serial.println("ROLL_CCW");

				} else if (horizSpeed > vertSpeed * DOMINANCE_RATIO &&
						   horizSpeed > rollSpeed * DOMINANCE_RATIO) {

					Serial.println("H_LINE");

				} else if (vertSpeed > horizSpeed * DOMINANCE_RATIO &&
						   vertSpeed > rollSpeed * DOMINANCE_RATIO) {

					Serial.println("V_LINE");

				} else {
					Serial.println("D_LINE");
				}

				lastGestureTime = millis();
			}
		}
	}

	delay(20);
}
