// প্রতিটি প্রশ্নে ইংরেজি (en) ও বাংলা (bn) উভয় ভার্সন রয়েছে।
// ইলেকট্রনিক্সে: কেন ব্যবহার হয়, কী কাজ করে, না করলে কী হবে—ব্যাখ্যা করা হয়েছে।
// প্রোগ্রামিংয়ে: কোডটি লাইন-বাই-লাইন ব্যাখ্যা করা হয়েছে।

const QUESTION_BANK = [
  // =========================================================
  // ELECTRONICS (12 Deep Troubleshooting & Component Questions)
  // =========================================================
  {
    id: "el_001",
    category: "electronics",
    difficulty: { en: "PRACTICAL", bn: "প্র্যাকটিক্যাল" },
    question: {
      en: "Why is a Flyback (Freewheeling) Diode connected in parallel across a relay coil or DC motor, and what happens if it is omitted?",
      bn: "রিলে কয়েল বা ডিসি মোটরের সাথে প্যারালালে কেন ফ্লাইব্যাক (Flyback) ডায়োড ব্যবহার করা হয়, এবং এটি ব্যবহার না করলে কী হবে?"
    },
    code: "",
    options: {
      en: [
        "It boosts motor RPM; without it, the motor runs at half speed",
        "It safely dissipates reverse voltage spikes when power turns off; without it, the high-voltage spike destroys the driver transistor or Arduino pin",
        "It converts AC to DC; without it, the relay vibrates continuously",
        "It limits steady-state current; without it, the battery drains faster"
      ],
      bn: [
        "এটি মোটরের গতি বাড়ায়; না দিলে মোটর অর্ধেক গতিতে ঘুরবে",
        "পাওয়ার বন্ধ করার সময় তৈরি হওয়া রিভার্স ভোল্টেজ স্পাইক শোষণ করে; না দিলে উচ্চ ভোল্টেজের ধাক্কায় ট্রানজিস্টর বা Arduino পিন পুড়ে যাবে",
        "এটি AC কে DC করে; না দিলে রিলে কাঁপতে থাকবে",
        "এটি কারেন্ট কমায়; না দিলে ব্যাটারি দ্রুত শেষ হবে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why used: Inductive coils store magnetic energy. What it does: When turned off, the diode gives circulating current a safe path. If NOT used: The collapsing magnetic field generates a massive reverse voltage spike (V = -L × di/dt) that punctures the switching transistor or microcontroller.",
      bn: "কেন ব্যবহার হয়: রিলে বা মোটরের কয়েল চুম্বকীয় শক্তি জমা রাখে। কাজ: সুইচ অফ করার মুহূর্তে ডায়োডটি কয়েলের জমা কারেন্টকে নিরাপদে ঘুরিয়ে নিঃশেষ করে দেয়। ব্যবহার না করলে কী হবে: হঠাৎ কারেন্ট বন্ধ হওয়ায় কয়েলে শত শত ভোল্টের উল্টো স্পাইক (L × di/dt) তৈরি হয়ে ড্রাইভার ট্রানজিস্টর বা Arduino পিন স্থায়ীভাবে নষ্ট করে ফেলবে।"
    }
  },
  {
    id: "el_002",
    category: "electronics",
    difficulty: { en: "TROUBLESHOOTING", bn: "প্রবলেম সলভিং" },
    question: {
      en: "Your Arduino UNO restarts automatically every time a Servo motor or DC motor starts moving, even though the code has no bugs. What is the most likely cause and fix?",
      bn: "কোডে কোনো ভুল না থাকা সত্ত্বেও সার্ভো বা ডিসি মোটর চালু হওয়ার সাথে সাথেই Arduino UNO রিস্টার্ট নিচ্ছে। এর মূল কারণ ও সমাধান কী?"
    },
    code: "",
    options: {
      en: [
        "The USB cable is too short; replace it with a longer cable",
        "Motor inrush current causes a sudden 5V brownout dip; power the motor separately with common GND and add a bulk electrolytic capacitor (470μF–1000μF)",
        "The Arduino clock crystal is overheating; lower the baud rate",
        "PWM frequency is too high; add a 10kΩ resistor in series with the motor power"
      ],
      bn: [
        "USB ক্যাবল বেশি ছোট; লম্বা ক্যাবল লাগাতে হবে",
        "মোটর চালুর মুহূর্তে অতিরিক্ত কারেন্ট টানায় 5V লাইনে ভোল্টেজ ড্রপ (Brownout) হচ্ছে; মোটরে আলাদা পাওয়ার সাপ্লাই (Common GND সহ) ও 470μF–1000μF ক্যাপাসিটর দিতে হবে",
        "Arduino ক্রিস্টাল গরম হয়ে যাচ্ছে; Baud rate কমাতে হবে",
        "PWM ফ্রিকোয়েন্সি বেশি; মোটরের পাওয়ারে 10kΩ রেজিস্টর সিরিজে লাগাতে হবে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why it happens: Motors draw high stall/inrush current at startup, dropping the 5V rail below the ATmega328P's Brown-Out Detection threshold (~4.3V), causing a reset. Fix: Use an external power source for motors (sharing GND) and a bulk decoupling capacitor to absorb sudden current spikes.",
      bn: "কেন এমন হয়: মোটর চালু হওয়ার মুহূর্তে হঠাৎ অনেক বেশি কারেন্ট (Inrush current) টানে, ফলে Arduino-র 5V লাইন হঠাৎ কমে গিয়ে রিস্টার্ট নেয়। সমাধান: মোটরের জন্য আলাদা ব্যাটারি/পাওয়ার সাপ্লাই ব্যবহার করতে হবে (দুই সাপ্লাইয়ের GND একসাথে যুক্ত রেখে) এবং পাওয়ার লাইনে একটি বড় ক্যাপাসিটর (470μF–1000μF) বসাতে হবে।"
    }
  },
  {
    id: "el_003",
    category: "electronics",
    difficulty: { en: "COMPONENT LOGIC", bn: "কম্পোনেন্ট লজিক" },
    question: {
      en: "Why is a Gate-to-Source pull-down resistor (e.g., 10kΩ) connected on an N-Channel MOSFET switching circuit, and what happens without it?",
      bn: "N-Channel MOSFET সুইচিং সার্কিটে Gate এবং Source-এর মাঝে কেন একটি 10kΩ Pull-down রেজিস্টর লাগানো হয়, এবং এটি না থাকলে কী ঘটবে?"
    },
    code: "",
    options: {
      en: [
        "It increases switching voltage; without it, the MOSFET never turns ON",
        "It discharges Gate capacitance to keep the MOSFET safely OFF when the control pin is floating (e.g., during Arduino boot); without it, the load may turn ON randomly or overheat in linear region",
        "It limits drain current; without it, the power supply short-circuits",
        "It converts DC to PWM; without it, the MOSFET buzzes loudly"
      ],
      bn: [
        "এটি সুইচিং ভোল্টেজ বাড়ায়; না থাকলে MOSFET কখনোই চালু হবে না",
        "কন্ট্রোল পিন ফ্লোটিং থাকলে (যেমন Arduino বুট হওয়ার সময়) Gate-এর চার্জ ডিসচার্জ করে MOSFET-কে নিরাপদে OFF রাখে; না থাকলে লোড নিজে থেকেই চালু হতে পারে বা অর্ধেক চালু হয়ে MOSFET অতিরিক্ত গরম হয়ে পুড়ে যেতে পারে",
        "এটি ড্রেইন কারেন্ট সীমিত করে; না থাকলে শর্ট সার্কিট হবে",
        "এটি DC কে PWM করে; না থাকলে শব্দ হবে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why used: A MOSFET Gate acts like a tiny capacitor with extremely high input impedance. What it does: The 10kΩ pull-down drains stray charge when the MCU pin is high-impedance at startup. If NOT used: Stray static noise can partially turn ON the MOSFET, causing high resistance heating and burnout.",
      bn: "কেন ব্যবহার হয়: MOSFET-এর Gate একটি ছোট ক্যাপাসিটরের মতো কাজ করে। কাজ: মাইক্রোকন্ট্রোলার চালু হওয়ার সময় পিনগুলো ফ্লোটিং থাকলে এই রেজিস্টর Gate-কে 0V-এ নামিয়ে MOSFET বন্ধ রাখে। ব্যবহার না করলে কী হবে: বাতাসের স্ট্যাটিক নয়েজে Gate আংশিক চার্জ হয়ে MOSFET অর্ধেক চালু (Linear region) অবস্থায় থাকবে এবং প্রচণ্ড গরম হয়ে পুড়ে যাবে।"
    }
  },
  {
    id: "el_004",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "Why do we place a series resistor (e.g., 1kΩ) between an Arduino digital pin and the Base of an NPN transistor (like BC547 or 2N2222)?",
      bn: "Arduino-র ডিজিটাল পিন এবং NPN ট্রানজিস্টরের (যেমন BC547) Base-এর মাঝে কেন একটি 1kΩ সিরিজ রেজিস্টর ব্যবহার করা হয়?"
    },
    code: "",
    options: {
      en: [
        "To increase the voltage from 5V to 12V",
        "To limit Base current because the Base-Emitter junction acts like a forward-biased diode (~0.7V); without it, excessive current burns both the Arduino pin and transistor",
        "To block reverse current from the collector",
        "To slow down the Arduino processor"
      ],
      bn: [
        "ভোল্টেজ 5V থেকে বাড়িয়ে 12V করার জন্য",
        "Base-Emitter জাংশন একটি ডায়োডের (~0.7V) মতো কাজ করে; রেজিস্টর ছাড়া সরাসরি 5V দিলে অতিরিক্ত কারেন্ট প্রবাহিত হয়ে Arduino পিন এবং ট্রানজিস্টর দুটিই পুড়ে যাবে",
        "কালেক্টর থেকে আসা রিভার্স কারেন্ট আটকাতে",
        "Arduino প্রসেসরের গতি কমাতে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why used: The Base-Emitter junction of a BJT is essentially a silicon diode dropping ~0.7V. What it does: The base resistor sets a safe current Ib = (5V - 0.7V) / R. If NOT used: The Arduino pin sees a near short-circuit to ground through 0.7V, exceeding its 40mA absolute max rating and damaging the pin.",
      bn: "কেন ব্যবহার হয়: ট্রানজিস্টরের Base-Emitter অংশটি একটি সাধারণ ডায়োডের মতো (~0.7V ড্রপ)। কাজ: রেজিস্টরটি Base কারেন্টকে নিরাপদ সীমায় রাখে। ব্যবহার না করলে কী হবে: Arduino-র 5V পিন প্রায় সরাসরি গ্রাউন্ডের সাথে শর্ট হয়ে যাবে এবং অতিরিক্ত কারেন্টে পিনটি নষ্ট হয়ে যাবে।"
    }
  },
  {
    id: "el_005",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "In a Zener diode voltage regulator circuit, why MUST a series resistor be connected before the Zener diode?",
      bn: "জেনার ডায়োড (Zener Diode) ভোল্টেজ রেগুলেটর সার্কিটে জেনার ডায়োডের আগে অবশ্যই একটি সিরিজ রেজিস্টর কেন লাগাতে হয়?"
    },
    code: "",
    options: {
      en: [
        "To drop the excess input voltage (Vin - Vz) and limit current through the Zener; without it, the Zener acts as a short above Vz and burns instantly",
        "To convert AC ripple into pure sine wave",
        "To increase the Zener breakdown voltage",
        "To prevent reverse polarity connection"
      ],
      bn: [
        "অতিরিক্ত ইনপুট ভোল্টেজ (Vin - Vz) ড্রপ করতে এবং কারেন্ট সীমিত রাখতে; রেজিস্টর না দিলে জেনার ডায়োড শর্ট হয়ে মুহূর্তেই পুড়ে যাবে",
        "AC রিপলকে সাইন ওয়েভে রূপান্তর করতে",
        "জেনার ব্রেকডাউন ভোল্টেজ বাড়াতে",
        "উল্টো ব্যাটারি সংযোগ আটকাতে"
      ]
    },
    answer: 0,
    explanation: {
      en: "Why used: When reverse-biased at its breakdown voltage Vz, a Zener diode maintains a nearly constant voltage regardless of current. What it does: The series resistor absorbs (Vin - Vz) and limits Iz. If NOT used: Connecting 12V directly across a 5.1V Zener causes massive current flow, destroying the diode immediately.",
      bn: "কেন ব্যবহার হয়: ব্রেকডাউন ভোল্টেজে পৌঁছানোর পর জেনার ডায়োড তার আড়াআড়িতে স্থির ভোল্টেজ ধরে রাখে। কাজ: সিরিজ রেজিস্টরটি অতিরিক্ত ভোল্টেজ (Vin - Vz) নিজের মধ্যে ড্রপ করে এবং কারেন্ট নিয়ন্ত্রণে রাখে। ব্যবহার না করলে কী হবে: সরাসরি সাপ্লাই ভোল্টেজ জেনার ডায়োডের ওপর পড়ায় প্রচণ্ড কারেন্ট প্রবাহিত হয়ে ডায়োডটি পুড়ে যাবে।"
    }
  },
  {
    id: "el_006",
    category: "electronics",
    difficulty: { en: "PRACTICAL", bn: "প্র্যাকটিক্যাল" },
    question: {
      en: "Why does an L298N motor driver drop roughly 1.8V to 2.5V from your battery voltage before reaching the motors?",
      bn: "L298N মোটর ড্রাইভার ব্যবহার করলে ব্যাটারির ভোল্টেজের চেয়ে মোটরে প্রায় 1.8V থেকে 2.5V কম পাওয়া যায় কেন?"
    },
    code: "",
    options: {
      en: [
        "Because the L298N is defective",
        "Because L298N uses older BJT Darlington transistors internally instead of modern MOSFETs, causing higher Vce(sat) voltage drop and heat",
        "Because the PWM duty cycle is locked at 50%",
        "Because the onboard 5V regulator steals motor power"
      ],
      bn: [
        "কারণ L298N মডিউলটি নষ্ট",
        "কারণ L298N-এর ভেতরে আধুনিক MOSFET-এর বদলে পুরনো BJT ডার্লিংটন ট্রানজিস্টর ব্যবহৃত হয়, যাতে বেশি ভোল্টেজ ড্রপ (Vce sat) ও তাপ তৈরি হয়",
        "কারণ PWM ডিউটি সাইকেল ৫০%-এ লক করা থাকে",
        "কারণ অনবোর্ড 5V রেগুলেটর মোটরের পাওয়ার নিয়ে নেয়"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why it happens: The L298N uses dual BJT Darlington pairs in its H-bridge. Each conducting transistor drops ~1V, losing ~2V total as heat. Practical fix: Either supply ~2V higher battery voltage (e.g., 9V–12V for 6V–9V motors) or upgrade to a MOSFET driver like TB6612FNG.",
      bn: "কেন এমন হয়: L298N চিপের ভেতরে BJT ডার্লিংটন ট্রানজিস্টর থাকে, যা কারেন্ট প্রবাহের সময় প্রায় 2V নিজেদের ভেতরেই তাপ হিসেবে অপচয় করে। সমাধান: মোটরের রেটেড ভোল্টেজের চেয়ে ~2V বেশি ব্যাটারি ভোল্টেজ দিতে হবে অথবা MOSFET ভিত্তিক TB6612FNG ড্রাইভার ব্যবহার করতে হবে।"
    }
  },
  {
    id: "el_007",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "What is the role of an Optocoupler (e.g., PC817) in a 220V AC relay module, and what is the risk if you drive the relay without electrical isolation?",
      bn: "220V AC রিলে মডিউলে Optocoupler (যেমন PC817) কেন ব্যবহার করা হয়, এবং আইসোলেশন ছাড়া চালালে কী ঝুঁকি থাকে?"
    },
    code: "",
    options: {
      en: [
        "It amplifies audio signals; without it, the relay makes no click sound",
        "It transfers the switching signal using infrared light with zero direct wire connection; without isolation, high-voltage AC surges or ground loops can reach and destroy your microcontroller or harm the user",
        "It steps down 220V AC to 5V DC; without it, the relay coil won't energize",
        "It stores backup power; without it, the relay turns off during power cuts"
      ],
      bn: [
        "এটি অডিও সিগন্যাল বাড়ায়; না থাকলে রিলে শব্দ করবে না",
        "এটি কোনো সরাসরি তারের সংযোগ ছাড়াই ইনফ্রারেড আলোর মাধ্যমে সিগন্যাল পাঠায়; আইসোলেশন না থাকলে 220V AC-এর হাই-ভোল্টেজ সার্জ মাইক্রোকন্ট্রোলার পুড়িয়ে দিতে পারে বা শক লাগার ঝুঁকি থাকে",
        "এটি 220V AC কে 5V DC করে; না থাকলে রিলে কাজ করবে না",
        "এটি ব্যাকআপ পাওয়ার জমা রাখে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why used: An optocoupler contains an internal LED and phototransistor separated by an insulating gap. What it does: Passes control signals optically. If NOT used: Any fault, inductive surge, or improper wiring on the high-voltage side can travel directly back into your MCU and PC via USB.",
      bn: "কেন ব্যবহার হয়: Optocoupler-এর ভেতরে একটি LED এবং একটি ফটোট্রানজিস্টর থাকে, যাদের মাঝে কোনো বৈদ্যুতিক সংযোগ নেই—শুধু আলোর মাধ্যমে সিগন্যাল যায়। ব্যবহার না করলে কী হবে: হাই-ভোল্টেজ AC সাইডে কোনো শর্ট সার্কিট বা সার্জ হলে তা সরাসরি মাইক্রোকন্ট্রোলার ও কম্পিউটারের USB পোর্ট নষ্ট করে দিতে পারে।"
    }
  },
  {
    id: "el_008",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "Why are 100nF ceramic capacitors placed in parallel with the two terminals of a small brushed DC motor?",
      bn: "ছোট ব্রাশড ডিসি মোটরের দুই টার্মিনালের সাথে প্যারালালে কেন 100nF সিরামিক ক্যাপাসিটর লাগানো হয়?"
    },
    code: "",
    options: {
      en: [
        "To reverse the motor rotation automatically",
        "To suppress high-frequency RF sparking noise generated by the motor brushes; without them, electrical noise interferes with nearby sensors, I2C, or Wi-Fi/RF modules",
        "To double the motor torque",
        "To prevent the motor from spinning backwards"
      ],
      bn: [
        "মোটরের ঘূর্ণন দিক স্বয়ংক্রিয়ভাবে উল্টে দেওয়ার জন্য",
        "মোটরের ব্রাশের স্পার্কিং থেকে তৈরি হওয়া হাই-ফ্রিকোয়েন্সি ইলেকট্রিক্যাল নয়েজ দমন করতে; না দিলে এই নয়েজ আশপাশের সেন্সর, I2C বা Wi-Fi/RF মডিউলে সমস্যা সৃষ্টি করে",
        "মোটরের টর্ক দ্বিগুণ করার জন্য",
        "মোটরকে উল্টো ঘোরা থেকে আটকাতে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why used: Brushed DC motors create tiny sparks at the commutator as they spin, radiating broad high-frequency EMI noise. What it does: Ceramic capacitors short high-frequency noise across the motor terminals while blocking DC. Without them, sensors like MPU6050 or wireless modules often freeze or corrupt data.",
      bn: "কেন ব্যবহার হয়: ব্রাশড ডিসি মোটর ঘোরার সময় ভেতরে সূক্ষ্ম স্পার্ক হয়, যা প্রচুর হাই-ফ্রিকোয়েন্সি ইলেকট্রিক্যাল নয়েজ ছড়ায়। কাজ: সিরামিক ক্যাপাসিটর সেই নয়েজকে শর্ট করে নষ্ট করে দেয়। ব্যবহার না করলে কী হবে: MPU6050 সেন্সর বা Wi-Fi/Bluetooth মডিউলের ডাটা নষ্ট হয়ে যেতে পারে।"
    }
  },
  {
    id: "el_009",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "Why do I2C communication lines (SDA and SCL) require Pull-Up resistors to VCC, and what happens if they are missing?",
      bn: "I2C কমিউনিকেশন লাইনে (SDA এবং SCL) কেন VCC-এর সাথে Pull-up রেজিস্টর লাগাতে হয়, এবং না থাকলে কী হবে?"
    },
    code: "",
    options: {
      en: [
        "Because I2C devices use Open-Drain outputs that can only pull lines LOW; without pull-up resistors, the lines never return HIGH and communication hangs",
        "Because I2C works on 24V AC",
        "To protect the OLED display from burning",
        "To slow down the clock speed to 1 Hz"
      ],
      bn: [
        "কারণ I2C ডিভাইসগুলো Open-Drain আউটপুট ব্যবহার করে যা লাইনকে শুধু LOW করতে পারে; Pull-up রেজিস্টর না থাকলে লাইন কখনো HIGH হতে পারবে না এবং কমিউনিকেশন আটকে যাবে",
        "কারণ I2C 24V AC-তে চলে",
        "OLED ডিসপ্লে পুড়ে যাওয়া থেকে বাঁচাতে",
        "ক্লক স্পিড 1 Hz-এ নামিয়ে আনতে"
      ]
    },
    answer: 0,
    explanation: {
      en: "Why used: I2C pins are open-drain (they only connect to GND for '0' and release for '1'). What it does: Pull-up resistors (typically 4.7kΩ) pull SDA/SCL back to VCC when released. If NOT used: Both lines stay stuck near 0V, causing the microcontroller to freeze while waiting for a bus response.",
      bn: "কেন ব্যবহার হয়: I2C পিনগুলো শুধু লাইনকে গ্রাউন্ড (LOW) করতে পারে, নিজে থেকে HIGH ভোল্টেজ দিতে পারে না। কাজ: Pull-up রেজিস্টর (সাধারণত 4.7kΩ) লাইন ছেড়ে দিলে সেটিকে আবার VCC (HIGH)-এ তুলে আনে। ব্যবহার না করলে কী হবে: SDA ও SCL লাইন সবসময় LOW হয়ে থাকবে এবং I2C ডিভাইস কাজ করবে না।"
    }
  },
  {
    id: "el_010",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "Why is a Schottky diode (like 1N5819 or SS34) preferred over a standard 1N4007 diode in high-frequency DC-DC boost/buck converters?",
      bn: "হাই-ফ্রিকোয়েন্সি DC-DC কনভার্টার বা সোলার সার্কিটে সাধারণ 1N4007 ডায়োডের বদলে কেন Schottky ডায়োড (যেমন 1N5819) ব্যবহার করা হয়?"
    },
    code: "",
    options: {
      en: [
        "Schottky diodes have a much lower forward voltage drop (~0.2V–0.4V) and ultra-fast switching speed; using a slow 1N4007 causes severe heat and efficiency loss at high frequencies",
        "1N4007 only works with negative voltage",
        "Schottky diodes can handle 10,000 Volts",
        "1N4007 has zero forward voltage drop"
      ],
      bn: [
        "Schottky ডায়োডের ফরওয়ার্ড ভোল্টেজ ড্রপ অনেক কম (~0.2V–0.4V) এবং সুইচিং গতি অত্যন্ত দ্রুত; হাই-ফ্রিকোয়েন্সিতে ধীরগতির 1N4007 ব্যবহার করলে অতিরিক্ত গরম হয়ে পাওয়ার লস হবে",
        "1N4007 শুধু নেগেটিভ ভোল্টেজে কাজ করে",
        "Schottky ডায়োড ১০,০০০ ভোল্ট সহ্য করতে পারে",
        "1N4007-এর কোনো ভোল্টেজ ড্রপ নেই"
      ]
    },
    answer: 0,
    explanation: {
      en: "Why used: Switching converters operate at tens or hundreds of kHz. What it does: A Schottky diode switches in nanoseconds and drops ~0.3V instead of ~0.7V–1.0V. If 1N4007 is used instead: Its slow reverse recovery time causes short-circuit spikes every cycle, overheating the diode and ruining efficiency.",
      bn: "কেন ব্যবহার হয়: সুইচিং কনভার্টার প্রতি সেকেন্ডে হাজার হাজার বার অন-অফ হয়। কাজ: Schottky ডায়োড ন্যানোসেকেন্ডে সুইচ করে এবং মাত্র ~0.3V ড্রপ করে। সাধারণ 1N4007 ব্যবহার করলে কী হবে: ধীরগতির সুইচিংয়ের কারণে প্রচণ্ড তাপ তৈরি হবে এবং সার্কিটের কার্যক্ষমতা (Efficiency) অনেক কমে যাবে।"
    }
  },
  {
    id: "el_011",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "What happens if you connect an electrolytic capacitor backwards (reverse polarity) in a DC power supply circuit?",
      bn: "ডিসি পাওয়ার সাপ্লাই সার্কিটে একটি ইলেকট্রোলাইটিক ক্যাপাসিটর উল্টো পোলারিটিতে (+ এবং - উল্টো করে) লাগালে কী ঘটবে?"
    },
    code: "",
    options: {
      en: [
        "It works as a negative voltage inverter",
        "The internal oxide insulating layer breaks down, causing high leakage current, rapid heating, gas buildup, and possible bulging or explosion",
        "It simply reduces its capacitance by half",
        "Nothing happens because capacitors are non-polarized"
      ],
      bn: [
        "এটি নেগেটিভ ভোল্টেজ ইনভার্টার হিসেবে কাজ করবে",
        "ভেতরের অক্সাইড ইনসুলেশন স্তর ভেঙে শর্ট সার্কিট হবে, দ্রুত গরম হয়ে ভেতরে গ্যাস জমবে এবং ক্যাপাসিটরটি ফুলে ফেটে যেতে পারে",
        "এর ক্যাপাসিট্যান্স অর্ধেক হয়ে যাবে",
        "কিছুই হবে না কারণ ক্যাপাসিটরের পোলারিটি নেই"
      ]
    },
    answer: 1,
    explanation: {
      en: "Why it happens: Electrolytic capacitors rely on a microscopic aluminum oxide layer formed only in one polarity. Reversing voltage dissolves that insulator, creating a low-resistance path that boils the electrolyte and vents or bursts the metal can.",
      bn: "কেন এমন হয়: ইলেকট্রোলাইটিক ক্যাপাসিটরের ভেতরের পাতলা অক্সাইড স্তর শুধু সঠিক পোলারিটিতেই ইনসুলেটর হিসেবে কাজ করে। উল্টো ভোল্টেজ দিলে সেই স্তর নষ্ট হয়ে প্রচণ্ড কারেন্ট প্রবাহিত হয়, ভেতরের তরল ফুটে গ্যাস তৈরি হয় এবং ক্যাপাসিটরটি বিস্ফোরিত হতে পারে।"
    }
  },
  {
    id: "el_012",
    category: "electronics",
    difficulty: { en: "PRACTICAL", bn: "প্র্যাকটিক্যাল" },
    question: {
      en: "Why is a Coupling (DC-blocking) Capacitor used between two amplifier stages or at an audio input?",
      bn: "দুটি অ্যামপ্লিফায়ার স্টেজের মাঝে বা অডিও ইনপুটে কেন একটি Coupling (DC-blocking) ক্যাপাসিটর ব্যবহার করা হয়?"
    },
    code: "",
    options: {
      en: [
        "It blocks DC bias voltage from shifting the next stage's operating point while allowing the AC audio signal to pass through freely",
        "It blocks AC audio and passes only DC power",
        "It increases the battery voltage",
        "It acts as a volume control knob"
      ],
      bn: [
        "এটি DC বায়াস ভোল্টেজকে আটকে দেয় যাতে পরের স্টেজের বায়াসিং নষ্ট না হয়, কিন্তু AC অডিও সিগন্যালকে সহজেই পার হতে দেয়",
        "এটি AC অডিও আটকে দেয় এবং শুধু DC পাওয়ার যেতে দেয়",
        "এটি ব্যাটারির ভোল্টেজ বাড়ায়",
        "এটি ভলিউম কন্ট্রোল নব হিসেবে কাজ করে"
      ]
    },
    answer: 0,
    explanation: {
      en: "Why used: Amplifier transistors sit at specific DC bias voltages. What it does: A series capacitor blocks DC (infinite reactance at 0 Hz) while passing AC audio signals. If NOT used: The DC voltage from Stage 1 flows into Stage 2, saturating the transistor and distorting or muting the sound.",
      bn: "কেন ব্যবহার হয়: অ্যামপ্লিফায়ার ট্রানজিস্টরগুলো নির্দিষ্ট DC বায়াস ভোল্টেজে সেট করা থাকে। কাজ: সিরিজ ক্যাপাসিটর DC ভোল্টেজকে আটকে রাখে কিন্তু AC অডিও সিগন্যালকে পরের ধাপে যেতে দেয়। ব্যবহার না করলে কী হবে: প্রথম স্টেজের DC ভোল্টেজ পরের স্টেজে ঢুকে বায়াসিং নষ্ট করে দেবে এবং শব্দ বিকৃত হয়ে যাবে।"
    }
  },

  // =========================================================
  // C / C++ & EMBEDDED (12 Line-by-Line & Bug-Fixing Questions)
  // =========================================================
  {
    id: "cpp_001",
    category: "cpp",
    difficulty: { en: "EMBEDDED BUG", bn: "এম্বেডেড বাগ" },
    question: {
      en: "In an Arduino sketch, a counter variable incremented inside an Interrupt Service Routine (ISR) never seems to update inside loop(). Why, and how do you fix it?",
      bn: "Arduino কোডে Interrupt (ISR)-এর ভেতরে একটি কাউন্টার ভেরিয়েবল বাড়ানো হচ্ছে, কিন্তু loop()-এর ভেতরে তার নতুন মান পাওয়া যাচ্ছে না। কেন এমন হচ্ছে এবং সমাধান কী?"
    },
    code: "int pulseCount = 0;\n\nvoid onPulse() {\n    pulseCount++;\n}\n\nvoid loop() {\n    if (pulseCount >= 10) { /* trigger */ }\n}",
    options: {
      en: [
        "Declare 'volatile int pulseCount = 0;' so the compiler always reads the updated value from RAM instead of caching it in a CPU register",
        "Change 'int' to 'float'",
        "Put 'delay(1000)' inside onPulse()",
        "Declare 'const int pulseCount = 0;'"
      ],
      bn: [
        "'volatile int pulseCount = 0;' লিখতে হবে, যাতে কম্পাইলার ভেরিয়েবলটিকে CPU রেজিস্টারে ক্যাশ না করে প্রতিবার RAM থেকে আপডেট হওয়া মান রিড করে",
        "'int' পরিবর্তন করে 'float' দিতে হবে",
        "onPulse()-এর ভেতরে 'delay(1000)' দিতে হবে",
        "'const int pulseCount = 0;' লিখতে হবে"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 1 declares 'pulseCount' as a normal int. The compiler sees loop() never modifies it directly, so it caches 'pulseCount' in a CPU register for speed. Meanwhile, Line 4 (onPulse ISR) updates RAM. Adding 'volatile' forces loop() to fetch the fresh value from RAM every time.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ সাধারণ 'int pulseCount' নেওয়া হয়েছে। কম্পাইলার দেখে loop()-এর ভেতরে এর মান বদলাচ্ছে না, তাই গতি বাড়াতে এটি CPU রেজিস্টারে পুরনো মান ক্যাশ করে রাখে। ওদিকে লাইন ৪-এ ইন্টারাপ্ট RAM-এ মান বদলালেও loop() তা জানতে পারে না। 'volatile' ব্যবহার করলে কম্পাইলার প্রতিবার সরাসরি RAM থেকে সর্বশেষ মান পড়ে।"
    }
  },
  {
    id: "cpp_002",
    category: "cpp",
    difficulty: { en: "TIMING LOGIC", bn: "টাইমিং লজিক" },
    question: {
      en: "Why is subtraction (millis() - prevTime >= interval) used instead of addition (millis() >= prevTime + interval) for non-blocking delays in C/C++?",
      bn: "Arduino বা C/C++-এ নন-ব্লকিং টাইমারের জন্য কেন যোগের বদলে বিয়োগ (millis() - prevTime >= interval) ব্যবহার করা হয়?"
    },
    code: "unsigned long prevTime = 0;\nif (millis() - prevTime >= 1000) {\n    prevTime = millis();\n}",
    options: {
      en: [
        "Subtraction is faster for the CPU than addition",
        "Subtraction safely handles unsigned integer rollover after ~49.7 days without freezing the timer",
        "Addition causes a syntax error with unsigned long",
        "millis() counts backwards every 24 hours"
      ],
      bn: [
        "CPU-এর জন্য যোগের চেয়ে বিয়োগ করা দ্রুততর",
        "প্রায় ৪৯.৭ দিন পর unsigned long ওভারফ্লো হয়ে শূন্যে ফিরে গেলেও বিয়োগের ফলাফল একদম সঠিক থাকে, ফলে টাইমার হ্যাং হয় না",
        "unsigned long-এর সাথে যোগ করলে সিনট্যাক্স এরর হয়",
        "millis() প্রতি ২৪ ঘণ্টা পর উল্টো দিকে গণনা করে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Line 1 stores time in a 32-bit unsigned long (max ~4,294,967,295 ms ≈ 49.7 days). When millis() overflows back to 0, 'prevTime + interval' overflows early, whereas unsigned subtraction '(millis() - prevTime)' wraps around mathematically and still produces the exact elapsed time!",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ সময় ৩২-বিট unsigned long-এ রাখা হয়েছে যা প্রায় ৪৯.৭ দিন পর সর্বোচ্চ সীমা ছাড়িয়ে আবার 0 হয়ে যায়। লাইন ২-এ unsigned বিয়োগ ব্যবহার করায় ওভারফ্লো হওয়ার মুহূর্তেও সঠিক অতিবাহিত সময় বের হয় এবং প্রোগ্রাম আটকে যায় না।"
    }
  },
  {
    id: "cpp_003",
    category: "cpp",
    difficulty: { en: "MEMORY & POINTERS", bn: "মেমোরি ও পয়েন্টার" },
    question: {
      en: "What serious bug exists in this C++ function that returns the address of a local variable?",
      bn: "নিচের C++ ফাংশনটিতে লোকাল ভেরিয়েবলের মেমোরি অ্যাড্রেস রিটার্ন করার কারণে কী মারাত্মক সমস্যা তৈরি হবে?"
    },
    code: "int* createNumber() {\n    int x = 42;\n    return &amp;x;\n}",
    options: {
      en: [
        "It causes a memory leak on the heap",
        "It returns a Dangling Pointer because 'x' is destroyed from the stack as soon as createNumber() finishes",
        "x cannot hold the value 42",
        "The pointer automatically copies 42 into global memory"
      ],
      bn: [
        "এটি হিপ মেমোরিতে মেমোরি লিক তৈরি করবে",
        "এটি একটি Dangling Pointer রিটার্ন করবে, কারণ ফাংশন শেষ হওয়ার সাথে সাথেই স্ট্যাক মেমোরি থেকে 'x' মুছে যায়",
        "x ভেরিয়েবলে 42 রাখা যায় না",
        "পয়েন্টারটি স্বয়ংক্রিয়ভাবে 42-কে গ্লোবাল মেমোরিতে কপি করে নেয়"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Line 2 allocates 'x' on the temporary call stack. Line 3 returns its memory address (&x). Once the function exits, that stack frame is reclaimed, leaving the caller holding a dangling pointer to invalid memory (Undefined Behavior).",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ 'x' ফাংশনের অস্থায়ী স্ট্যাক মেমোরিতে তৈরি হয়। লাইন ৩-এ তার মেমোরি ঠিকানা (&x) রিটার্ন করা হয়। কিন্তু ফাংশন শেষ হওয়া মাত্রই 'x' মুছে যায়, ফলে ওই অ্যাড্রেসটি একটি অবৈধ বা Dangling Pointer-এ পরিণত হয়।"
    }
  },
  {
    id: "cpp_004",
    category: "cpp",
    difficulty: { en: "C++ CONCEPT", bn: "C++ কনসেপ্ট" },
    question: {
      en: "What happens when the 'static' keyword is used on a local variable inside a C/C++ function, and what will this code print?",
      bn: "C/C++ ফাংশনের ভেতরে লোকাল ভেরিয়েবলের আগে 'static' লিখলে কী হয়, এবং নিচের কোডটি কী প্রিন্ট করবে?"
    },
    code: "void counter() {\n    static int count = 0;\n    count++;\n    printf(\"%d \", count);\n}\nint main() {\n    counter(); counter(); counter();\n}",
    options: {
      en: [
        "1 1 1",
        "1 2 3",
        "0 1 2",
        "Compilation error: static cannot be used inside functions"
      ],
      bn: [
        "1 1 1",
        "1 2 3",
        "0 1 2",
        "কম্পাইলেশন এরর: ফাংশনের ভেতরে static ব্যবহার করা যায় না"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Line 2 initializes 'static int count = 0' ONLY ONCE for the entire program lifetime and preserves its value between calls. Line 3 increments it on each call (1, then 2, then 3), so Line 4 prints '1 2 3'.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ 'static int count = 0' পুরো প্রোগ্রামে মাত্র একবারই 0 দিয়ে ইনিশিয়ালাইজ হয় এবং ফাংশন শেষ হলেও এর মান মুছে যায় না। তাই প্রতিবার ফাংশন কল হলে লাইন ৩-এ মান ১ করে বেড়ে লাইন ৪-এ '1 2 3' প্রিন্ট করে।"
    }
  },
  {
    id: "cpp_005",
    category: "cpp",
    difficulty: { en: "LOGIC BUG", bn: "লজিক বাগ" },
    question: {
      en: "A programmer wrote 'if (status = 0)' instead of 'if (status == 0)' in C. What happens when this code runs?",
      bn: "একজন প্রোগ্রামার C কোডে 'if (status == 0)' লেখার বদলে ভুল করে 'if (status = 0)' লিখেছেন। কোডটি রান করলে কী ঘটবে?"
    },
    code: "int status = 1;\nif (status = 0) {\n    printf(\"OFF\");\n} else {\n    printf(\"ON\");\n}",
    options: {
      en: [
        "It prints OFF",
        "It assigns 0 to 'status', evaluates the condition as false (0), and prints ON while silently corrupting 'status'",
        "The C compiler refuses to compile it",
        "It crashes with a segmentation fault"
      ],
      bn: [
        "এটি OFF প্রিন্ট করবে",
        "এটি 'status'-এর মান 0 করে দেবে, শর্তটিকে মিথ্যা (0) ধরে else ব্লকে গিয়ে ON প্রিন্ট করবে এবং গোপনে ভেরিয়েবলের মান বদলে দেবে",
        "C কম্পাইলার কোডটি কম্পাইল করবে না",
        "এটি সেগমেন্টেশন ফল্ট হয়ে ক্র্যাশ করবে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Line 1 sets status = 1. Line 2 uses '=' (assignment) instead of '==' (comparison), overwriting status with 0. In C, the value of the assignment (0) is treated as false, so execution jumps to Line 5 and prints 'ON'.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ status = 1 ছিল। লাইন ২-এ তুলনা (==)-এর বদলে অ্যাসাইনমেন্ট (=) ব্যবহার করায় status-এর মান 0 হয়ে যায়। C-তে 0 মানে মিথ্যা (False), তাই কোডটি লাইন ৫-এ গিয়ে 'ON' প্রিন্ট করে।"
    }
  },
  {
    id: "cpp_006",
    category: "cpp",
    difficulty: { en: "BITWISE EMBEDDED", bn: "বিটওয়াইজ লজিক" },
    question: {
      en: "In microcontroller register programming, why do we write 'PORTB |= (1 << 3);' instead of 'PORTB = 0b00001000;' to turn ON pin 3?",
      bn: "মাইক্রোকন্ট্রোলার রেজিস্টার প্রোগ্রামিংয়ে ৩ নম্বর পিন চালু করতে সরাসরি 'PORTB = 0b00001000;' না লিখে কেন 'PORTB |= (1 << 3);' লেখা হয়?"
    },
    code: "PORTB |= (1 << 3);",
    options: {
      en: [
        "Because bitwise OR sets ONLY bit 3 to 1 while preserving the current ON/OFF states of all other 7 pins on PORTB",
        "Because binary literals do not work in C",
        "Because (1 << 3) turns OFF all other pins safely",
        "Because |= uses less flash memory than ="
      ],
      bn: [
        "কারণ বিটওয়াইজ OR ব্যবহার করলে PORTB-এর বাকি ৭টি পিনের বর্তমান অবস্থা অপরিবর্তিত রেখে শুধুমাত্র ৩ নম্বর বিটটি 1 হয়",
        "কারণ C-তে বাইনারি সংখ্যা কাজ করে না",
        "কারণ (1 << 3) বাকি সব পিন নিরাপদে বন্ধ করে দেয়",
        "কারণ |= চিহ্ন = চিহ্নের চেয়ে কম ফ্ল্যাশ মেমোরি নেয়"
      ]
    },
    answer: 0,
    explanation: {
      en: "How it works: '(1 << 3)' creates the bitmask 00001000. Using '|=' (bitwise OR assignment) forces bit 3 to 1 without overwriting bits 0–2 or 4–7. If you used '=', you would accidentally turn OFF every other active pin on that port!",
      bn: "কীভাবে কাজ করে: '(1 << 3)' বাইনারি 00001000 তৈরি করে। '|=' (বিটওয়াইজ OR) ব্যবহার করলে বাকি পিনগুলো যেমন ছিল তেমনই থাকে এবং শুধু ৩ নম্বর পিনটি 1 হয়। সরাসরি '=' লিখলে ওই পোর্টের অন্য চালু পিনগুলো হঠাৎ বন্ধ হয়ে যেত!"
    }
  },
  {
    id: "cpp_007",
    category: "cpp",
    difficulty: { en: "C++ OOP", bn: "C++ OOP" },
    question: {
      en: "Why should a base class in C++ have a 'virtual' destructor when deleting a derived class object through a base class pointer?",
      bn: "C++-এ বেস ক্লাস পয়েন্টারের মাধ্যমে ডিরাইভড ক্লাসের অবজেক্ট ডিলিট করার সময় বেস ক্লাসের ডিস্ট্রাক্টর কেন 'virtual' হওয়া জরুরি?"
    },
    code: "class Base {\npublic:\n    virtual ~Base() {}\n};",
    options: {
      en: [
        "Without 'virtual', only Base's destructor runs and Derived's destructor is skipped, causing resource/memory leaks",
        "It prevents the Base class from being inherited",
        "It makes the object allocate faster",
        "Without 'virtual', the code will not compile"
      ],
      bn: [
        "'virtual' না দিলে শুধুমাত্র Base-এর ডিস্ট্রাক্টর চলবে এবং Derived-এর ডিস্ট্রাক্টর বাদ পড়ে মেমোরি লিক তৈরি হবে",
        "এটি Base ক্লাসকে ইনহেরিট করা থেকে আটকায়",
        "এটি অবজেক্ট দ্রুত তৈরি করতে সাহায্য করে",
        "'virtual' না দিলে কোড কম্পাইল হবে না"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Declaring 'virtual ~Base()' enables dynamic dispatch during deletion. When 'delete basePtr;' runs, C++ calls the Derived destructor first and then Base's destructor. Without 'virtual', Derived cleanup is skipped!",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ৩-এ 'virtual ~Base()' লেখার ফলে বেস পয়েন্টার ডিলিট করার সময় প্রথমে Derived ক্লাসের ডিস্ট্রাক্টর এবং পরে Base ক্লাসের ডিস্ট্রাক্টর কল হয়। এটি না থাকলে Derived ক্লাসের মেমোরি মুক্ত না হয়ে মেমোরি লিক হবে।"
    }
  },
  {
    id: "cpp_008",
    category: "cpp",
    difficulty: { en: "DATA TYPES", bn: "ডাটা টাইপ" },
    question: {
      en: "In C/C++, what is the output of dividing two integers 'float avg = 5 / 2;' and why?",
      bn: "C/C++-এ 'float avg = 5 / 2;' লিখলে 'avg'-এর মান কত হবে এবং কেন?"
    },
    code: "float avg = 5 / 2;\nprintf(\"%.1f\", avg);",
    options: {
      en: [
        "2.5",
        "2.0 (because 5 and 2 are both integers, integer division happens first before storing in float)",
        "3.0",
        "0.0"
      ],
      bn: [
        "2.5",
        "2.0 (কারণ 5 এবং 2 দুটিই ইন্টিজার হওয়ায় আগেই পূর্ণসংখ্যার ভাগ হয়ে 2 তৈরি হয়, তারপর তা float-এ জমা হয়)",
        "3.0",
        "0.0"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: On Line 1, C evaluates the right side '5 / 2' first. Since both operands are 'int', integer division truncates 2.5 to 2, and then converts 2 to 2.0f. To get 2.5, write '5.0f / 2'.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ ডানপাশের '5 / 2' আগে হিসাব হয়। দুটি সংখ্যাই পূর্ণসংখ্যা (int) হওয়ায় ভাগফল 2.5-এর দশমিক অংশ বাদ গিয়ে 2 হয় এবং পরে তা 2.0 হিসেবে float-এ জমা হয়। সঠিক 2.5 পেতে '5.0f / 2' লিখতে হবে।"
    }
  },

  // =========================================================
  // PYTHON (12 Line-by-Line, Practical & Gotcha Questions)
  // =========================================================
  {
    id: "py_001",
    category: "python",
    difficulty: { en: "PYTHON GOTCHA", bn: "PYTHON ট্রিক" },
    question: {
      en: "Why should you NEVER use a mutable list (like items=[]) as a default function argument in Python, and what does this code print?",
      bn: "Python ফাংশনে ডিফল্ট আর্গুমেন্ট হিসেবে কখনোই খালি লিস্ট (items=[]) ব্যবহার করা উচিত নয় কেন, এবং নিচের কোডটি কী প্রিন্ট করবে?"
    },
    code: "def add_sensor(name, items=[]):\n    items.append(name)\n    return items\n\nprint(add_sensor('DHT11'))\nprint(add_sensor('BMP280'))",
    options: {
      en: [
        "['DHT11'] and ['BMP280']",
        "['DHT11'] and ['DHT11', 'BMP280'] (because the default list is created once at function definition and shared across all calls)",
        "TypeError: list cannot be a default argument",
        "[] and []"
      ],
      bn: [
        "['DHT11'] এবং ['BMP280']",
        "['DHT11'] এবং ['DHT11', 'BMP280'] (কারণ ডিফল্ট লিস্টটি ফাংশন তৈরির সময় মাত্র একবার তৈরি হয় এবং প্রতিবার কল করার সময় একই লিস্ট শেয়ার হয়)",
        "TypeError: লিস্ট ডিফল্ট আর্গুমেন্ট হতে পারে না",
        "[] এবং []"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Line 1 creates the default list [] once when 'def' is executed. Line 5 appends 'DHT11' to that list. Line 6 reuses the SAME list and appends 'BMP280', printing ['DHT11', 'BMP280']. Fix: Use 'items=None' and create 'items = []' inside the function.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ ফাংশন ডিফাইন করার সময় একবারই লিস্টটি মেমোরিতে তৈরি হয়। লাইন ৫-এ তাতে 'DHT11' যোগ হয় এবং লাইন ৬-এ আবার সেই একই লিস্টে 'BMP280' যোগ হয়ে ['DHT11', 'BMP280'] প্রিন্ট করে। সমাধান: 'items=None' ব্যবহার করা।"
    }
  },
  {
    id: "py_002",
    category: "python",
    difficulty: { en: "BEST PRACTICE", bn: "বেস্ট প্র্যাকটিস" },
    question: {
      en: "Why is the 'with open(...)' context manager preferred over manual 'f = open(...)' in Python, and what happens if an error occurs before f.close()?",
      bn: "Python-এ ফাইল হ্যান্ডলিংয়ের সময় সাধারণ 'f = open(...)'-এর বদলে কেন 'with open(...)' ব্যবহার করা হয়, এবং মাঝপথে এরর হলে কী সুবিধা পাওয়া যায়?"
    },
    code: "with open('sensor_log.txt', 'w') as f:\n    f.write('Voltage: 12.4V')",
    options: {
      en: [
        "It automatically closes the file and flushes data to disk even if an exception occurs inside the block; without it, open file handles can leak or lose buffered data",
        "It encrypts the text file automatically",
        "It makes file writing 100x faster by skipping the hard drive",
        "Manual open() cannot write strings"
      ],
      bn: [
        "ব্লকের ভেতরে কোনো এরর বা এক্সসেপশন ঘটলেও এটি স্বয়ংক্রিয়ভাবে ফাইল বন্ধ করে ডাটা ডিস্কে সেভ করে; এটি না দিলে ফাইল খোলা থেকে মেমোরি লিক বা ডাটা হারিয়ে যেতে পারে",
        "এটি টেক্সট ফাইলকে স্বয়ংক্রিয়ভাবে এনক্রিপ্ট করে",
        "এটি হার্ডড্রাইভ ছাড়াই ডাটা সেভ করে",
        "সাধারণ open() দিয়ে স্ট্রিং লেখা যায় না"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 1 opens the file via Python's context manager protocol (__enter__). Line 2 writes data. When indentation ends—even if an exception crashes Line 2—Python automatically calls __exit__ to flush buffers and close the file safely.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ 'with' কনটেক্সট ম্যানেজার ফাইলটি ওপেন করে। লাইন ২-এ ডাটা লেখা হয়। ব্লক শেষ হওয়া মাত্র—এমনকি মাঝপথে এরর হলেও—Python নিজে থেকেই ফাইলটি নিরাপদে ক্লোজ করে দেয়।"
    }
  },
  {
    id: "py_003",
    category: "python",
    difficulty: { en: "OPERATORS", bn: "অপারেটর লজিক" },
    question: {
      en: "What is the difference between '==' and 'is' in Python, and what does this snippet output?",
      bn: "Python-এ '==' এবং 'is' অপারেটরের মধ্যে পার্থক্য কী, এবং নিচের কোডটি কী আউটপুট দেবে?"
    },
    code: "x = [1, 2, 3]\ny = [1, 2, 3]\nprint(x == y, x is y)",
    options: {
      en: [
        "True True",
        "True False (because '==' compares values, while 'is' checks if both variables point to the exact same object in memory)",
        "False True",
        "False False"
      ],
      bn: [
        "True True",
        "True False (কারণ '==' দুটি ভেরিয়েবলের মান তুলনা করে, আর 'is' চেক করে দুটি মেমোরির একই অবজেক্টকে নির্দেশ করছে কি না)",
        "False True",
        "False False"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Lines 1 and 2 create two separate list objects in RAM with identical contents. On Line 3, 'x == y' checks value equality (True), whereas 'x is y' checks memory identity (False).",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১ ও ২-এ মেমোরির আলাদা দুটি জায়গায় একই মানের দুটি লিস্ট তৈরি হয়েছে। লাইন ৩-এ 'x == y' মান সমান কি না দেখে True দেয়, কিন্তু 'x is y' আলাদা মেমোরি অ্যাড্রেস হওয়ায় False দেয়।"
    }
  },
  {
    id: "py_004",
    category: "python",
    difficulty: { en: "MEMORY EFFICIENCY", bn: "মেমোরি অপ্টিমাইজেশন" },
    question: {
      en: "Why would you use a Generator Expression '(x*x for x in range(1000000))' instead of a List Comprehension '[x*x for x in range(1000000)]' when processing huge sensor logs?",
      bn: "বিশাল ডাটা বা সেন্সর লগ প্রসেস করার সময় লিস্ট কম্প্রিহেনশন '[...]' এর বদলে কেন জেনারেটর এক্সপ্রেশন '(...)' ব্যবহার করা হয়?"
    },
    code: "gen = (x * x for x in range(1000000))\nprint(next(gen))",
    options: {
      en: [
        "A generator computes one item on-the-fly when requested without storing all 1,000,000 items in RAM at once, saving massive memory",
        "A generator sorts the numbers automatically",
        "List comprehensions only work up to 100 items",
        "Generators run on the GPU automatically"
      ],
      bn: [
        "জেনারেটর একসাথে ১০ লক্ষ আইটেম RAM-এ জমা না রেখে প্রয়োজন অনুযায়ী একটি করে মান তৈরি করে, ফলে প্রচুর মেমোরি সাশ্রয় হয়",
        "জেনারেটর সংখ্যাগুলোকে স্বয়ংক্রিয়ভাবে সাজিয়ে দেয়",
        "লিস্ট কম্প্রিহেনশন ১০০টির বেশি আইটেমে কাজ করে না",
        "জেনারেটর স্বয়ংক্রিয়ভাবে GPU-তে রান হয়"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 1 creates a lazy generator object using parentheses—consuming almost zero RAM regardless of range size. Line 2 calls next(gen), calculating only the very first value (0 × 0 = 0).",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ প্রথম বন্ধনী () ব্যবহার করায় একটি লেজি জেনারেটর তৈরি হয়েছে যা RAM-এ পুরো লিস্ট জমা রাখে না। লাইন ২-এ next(gen) কল করলে শুধু প্রথম মানটি (0) হিসাব করে দেয়।"
    }
  },
  {
    id: "py_005",
    category: "python",
    difficulty: { en: "ERROR HANDLING", bn: "এরর হ্যান্ডলিং" },
    question: {
      en: "In a Python serial port reader script, why is 'try...except' essential around 'int(serial_line)'?",
      bn: "Arduino থেকে Serial পোর্টের ডাটা পড়ার Python স্ক্রিপ্টে 'int(serial_line)'-এর চারপাশে কেন 'try...except' ব্লক রাখা জরুরি?"
    },
    code: "try:\n    val = int(b'45\\r\\n')\nexcept ValueError:\n    val = 0\nprint(val)",
    options: {
      en: [
        "Serial lines often arrive incomplete or with noise characters at startup; 'try...except' catches ValueError cleanly instead of crashing the whole script",
        "int() cannot convert bytes without try...except",
        "It speeds up USB serial baud rate",
        "except converts strings into floating-point arrays"
      ],
      bn: [
        "সিরিয়াল ডাটা শুরুর দিকে অসম্পূর্ণ বা নয়েজ ক্যারেক্টারসহ আসতে পারে; 'try...except' ব্যবহার করলে পুরো প্রোগ্রাম ক্র্যাশ না করে ValueError সামলে নেওয়া যায়",
        "try...except ছাড়া int() কাজ করে না",
        "এটি USB সিরিয়াল স্পিড বাড়ায়",
        "except স্ট্রিংকে ফ্লোটিং অ্যারেতে রূপান্তর করে"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 2 parses clean bytes into integer 45. If line noise sends '4#5', Python raises ValueError and jumps to Line 3–4, safely setting val = 0 instead of terminating your data logger.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ বাইট ডাটাকে পূর্ণসংখ্যা 45-এ রূপান্তর করা হচ্ছে। যদি সিরিয়াল নয়েজের কারণে ভাঙা ডাটা আসে, তবে ক্র্যাশ না করে লাইন ৩-৪-এ গিয়ে নিরাপদে val = 0 সেট করে প্রোগ্রাম সচল রাখবে।"
    }
  },
  {
    id: "py_006",
    category: "python",
    difficulty: { en: "DATA STRUCTURES", bn: "ডাটা স্ট্রাকচার" },
    question: {
      en: "When checking if an ID exists among 500,000 items ('if item in collection:'), why is a Python 'set' dramatically faster than a 'list'?",
      bn: "৫ লক্ষ আইটেমের ভেতর কোনো একটি মান খুঁজতে ('if item in collection:') Python-এ 'list'-এর চেয়ে 'set' কেন অনেক বেশি দ্রুত কাজ করে?"
    },
    code: "valid_ids = {101, 102, 103}\nprint(102 in valid_ids)",
    options: {
      en: [
        "A set uses a hash table for O(1) instant lookup, whereas a list scans items one-by-one in O(n) time",
        "A list stores data on the hard disk",
        "A set compresses numbers into 1 bit",
        "Lists do not support the 'in' operator"
      ],
      bn: [
        "set হ্যাশ টেবিল ব্যবহার করে O(1) সময়ে সরাসরি খুঁজে বের করে, কিন্তু list শুরু থেকে শেষ পর্যন্ত একটি একটি করে O(n) সময়ে খোঁজে",
        "list হার্ডডিস্কে ডাটা রাখে",
        "set সংখ্যাকে ১ বিটে সংকুচিত করে",
        "list-এ 'in' অপারেটর কাজ করে না"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 1 creates a hash-based set. Line 2 hashes 102 and jumps straight to its memory bucket in constant O(1) time, regardless of whether the set has 3 items or 3 million items.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ১-এ হ্যাশ টেবিল ভিত্তিক একটি set তৈরি হয়েছে। লাইন ২-এ '102 in valid_ids' চেক করার সময় লুপ চালিয়ে খোঁজার বদলে হ্যাশ কোডের মাধ্যমে মুহূর্তেই অবস্থান বের করে ফেলে।"
    }
  },
  {
    id: "py_007",
    category: "python",
    difficulty: { en: "STRING & SLICING", bn: "স্ট্রিং ও স্লাইসিং" },
    question: {
      en: "What will be the exact output of this Python string manipulation code?",
      bn: "নিচের Python স্ট্রিং কোডটির সঠিক আউটপুট কী হবে?"
    },
    code: "packet = 'TEMP:29.8:OK'\nparts = packet.split(':')\nprint(parts[1], packet[::-1][:2])",
    options: {
      en: [
        "29.8 KO",
        "TEMP OK",
        "29.8 OK",
        "OK 29.8"
      ],
      bn: [
        "29.8 KO",
        "TEMP OK",
        "29.8 OK",
        "OK 29.8"
      ]
    },
    answer: 0,
    explanation: {
      en: "Line-by-line: Line 2 splits 'TEMP:29.8:OK' at ':' into ['TEMP', '29.8', 'OK']. On Line 3, parts[1] is '29.8'. Meanwhile, packet[::-1] reverses the string to 'KO:8.92:PMET', and [:2] grabs its first two characters: 'KO'.",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ২-এ ':' চিহ্ন ধরে ভাগ করলে ['TEMP', '29.8', 'OK'] লিস্ট তৈরি হয়। লাইন ৩-এ parts[1] মানে '29.8'। আর packet[::-1] পুরো স্ট্রিংটি উল্টে 'KO:8.92:PMET' করে এবং [:2] তার প্রথম দুটি অক্ষর 'KO' নেয়।"
    }
  },
  {
    id: "py_008",
    category: "python",
    difficulty: { en: "SCOPE & FUNCTIONS", bn: "স্কোপ ও ফাংশন" },
    question: {
      en: "What happens when this Python code tries to modify a global variable inside a function without the 'global' keyword?",
      bn: "নিচের Python কোডে 'global' কীওয়ার্ড ছাড়া ফাংশনের ভেতর থেকে গ্লোবাল ভেরিয়েবলের মান বাড়াতে গেলে কী ঘটবে?"
    },
    code: "voltage = 5\ndef boost():\n    voltage += 3\nboost()",
    options: {
      en: [
        "voltage becomes 8",
        "UnboundLocalError: local variable 'voltage' referenced before assignment",
        "voltage stays 5 with no error",
        "voltage becomes 3"
      ],
      bn: [
        "voltage-এর মান 8 হয়ে যাবে",
        "UnboundLocalError: local variable 'voltage' referenced before assignment এরর দেখাবে",
        "কোনো এরর ছাড়াই voltage 5 থাকবে",
        "voltage-এর মান 3 হয়ে যাবে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Line-by-line: Because Line 3 assigns to 'voltage' (+=), Python treats 'voltage' as a local variable inside boost(). When it tries to read 'voltage' before assigning it locally, Python raises UnboundLocalError. Fix: Add 'global voltage' inside boost().",
      bn: "লাইন-বাই-লাইন ব্যাখ্যা: লাইন ৩-এ 'voltage += 3' অ্যাসাইনমেন্ট থাকায় Python 'voltage'-কে ফাংশনের ভেতরের লোকাল ভেরিয়েবল ধরে নেয়। কিন্তু লোকাল মান সেট করার আগেই পড়তে যাওয়ায় UnboundLocalError তৈরি হয়। সমাধান: ফাংশনের শুরুতে 'global voltage' লিখতে হবে।"
    }
  }
];
