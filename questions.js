// প্রতিটি প্রশ্নে ইংরেজি (en) ও বাংলা (bn) উভয় ভার্সন রাখা হয়েছে।
const QUESTION_BANK = [
  // ================= ELECTRONICS =================
  {
    id: "el_001",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "Why is a Flyback (Freewheeling) Diode connected in parallel across a relay coil or DC motor?",
      bn: "রিলে কয়েল বা ডিসি মোটরের সাথে প্যারালালে কেন একটি ফ্লাইব্যাক (Flyback/Freewheeling) ডায়োড যুক্ত করা হয়?"
    },
    code: "",
    options: {
      en: [
        "To increase the speed of the motor",
        "To protect the switching transistor/Arduino pin from high reverse voltage spikes when power turns off",
        "To convert AC voltage into pure DC voltage",
        "To reduce the resistance of the coil"
      ],
      bn: [
        "মোটরের গতি (Speed) বৃদ্ধি করার জন্য",
        "পাওয়ার বন্ধ করার মুহূর্তে তৈরি হওয়া উচ্চ রিভার্স ভোল্টেজ স্পাইক থেকে ট্রানজিস্টর বা Arduino পিনকে রক্ষা করার জন্য",
        "AC ভোল্টেজকে বিশুদ্ধ DC ভোল্টেজে রূপান্তর করার জন্য",
        "কয়েলের রেজিস্ট্যান্স কমানোর জন্য"
      ]
    },
    answer: 1,
    explanation: {
      en: "Inductive loads like relay coils store magnetic energy. When power suddenly turns off, the collapsing magnetic field creates a high reverse voltage spike (L × di/dt). Without a flyback diode, this spike can destroy your MOSFET, transistor, or microcontroller pin.",
      bn: "রিলে কয়েল বা মোটরের মতো ইনডাক্টিভ লোড চুম্বকীয় শক্তি জমা রাখে। হঠাৎ বিদ্যুৎ বন্ধ করলে সেই চুম্বকক্ষেত্র ভেঙে গিয়ে প্রচণ্ড উচ্চ রিভার্স ভোল্টেজ স্পাইক (L × di/dt) তৈরি করে। ফ্লাইব্যাক ডায়োড ব্যবহার না করলে এই হাই ভোল্টেজ স্পাইক আপনার ট্রানজিস্টর, MOSFET বা Arduino পিন পুড়িয়ে ফেলবে।"
    }
  },
  {
    id: "el_002",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What happens if you connect an LED directly across a 5V power supply without a series current-limiting resistor?",
      bn: "কোনো সিরিজ রেজিস্টর ছাড়া সরাসরি 5V পাওয়ার সাপ্লাইয়ে একটি LED যুক্ত করলে কী ঘটবে?"
    },
    code: "",
    options: {
      en: [
        "The LED glows dimly",
        "The LED blinks automatically",
        "Excessive current flows through the LED and burns it out almost instantly",
        "Nothing happens, it works normally"
      ],
      bn: [
        "LED-টি হালকা আলো দেবে",
        "LED-টি নিজে থেকেই ব্লিংক করতে থাকবে",
        "LED-এর ভেতর দিয়ে অতিরিক্ত কারেন্ট প্রবাহিত হয়ে মুহূর্তেই এটি পুড়ে নষ্ট হয়ে যাবে",
        "কিছুই হবে না, স্বাভাবিকভাবেই চলবে"
      ]
    },
    answer: 2,
    explanation: {
      en: "Once supply voltage exceeds an LED's forward voltage (~2V–3.2V), its internal resistance drops near zero. Without a series resistor to limit current (to ~10–20 mA), huge current rushes through and destroys the LED junction.",
      bn: "LED-এর ফরওয়ার্ড ভোল্টেজের (~2V–3.2V) চেয়ে বেশি ভোল্টেজ দিলে এর অভ্যন্তরীণ রেজিস্ট্যান্স প্রায় শূন্য হয়ে যায়। কারেন্ট সীমিত রাখার জন্য সিরিজ রেজিস্টর না দিলে অতিরিক্ত কারেন্ট প্রবাহিত হয়ে LED-এর জাংশন পুড়ে নষ্ট হয়ে যায়।"
    }
  },
  {
    id: "el_003",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "Why are small 100nF (0.1μF) ceramic decoupling capacitors placed right next to the VCC and GND pins of an IC or microcontroller?",
      bn: "মাইক্রোকন্ট্রোলার বা IC-এর VCC এবং GND পিনের ঠিক পাশেই কেন ছোট 100nF (0.1μF) সিরামিক ডিকাপলিং ক্যাপাসিটর বসানো হয়?"
    },
    code: "",
    options: {
      en: [
        "To run the IC for hours without a battery",
        "To filter out high-frequency noise and supply instant current spikes during fast switching",
        "To step down 12V to 5V",
        "To act as a fuse during short circuits"
      ],
      bn: [
        "ব্যাটারি ছাড়াই কয়েক ঘণ্টা IC চালানোর জন্য",
        "হাই-ফ্রিকোয়েন্সি নয়েজ ফিল্টার করতে এবং দ্রুত সুইচিংয়ের সময় তাৎক্ষণিক কারেন্ট সরবরাহ করতে",
        "12V কে কমিয়ে 5V করার জন্য",
        "শর্ট সার্কিটের সময় ফিউজ হিসেবে কাজ করার জন্য"
      ]
    },
    answer: 1,
    explanation: {
      en: "Digital ICs switch millions of times per second, causing sudden tiny current demands. Without a decoupling capacitor close to the power pins, PCB trace inductance causes voltage dips and noise that can make the microcontroller reset or glitch.",
      bn: "ডিজিটাল IC প্রতি সেকেন্ডে লক্ষ লক্ষ বার সুইচিং করে, ফলে মুহূর্তের জন্য হঠাৎ কারেন্টের চাহিদা তৈরি হয়। পাওয়ার পিনের কাছে ডিকাপলিং ক্যাপাসিটর না থাকলে ভোল্টেজ ড্রপ ও নয়েজ তৈরি হয়ে মাইক্রোকন্ট্রোলার রিসেট বা হ্যাং হয়ে যেতে পারে।"
    }
  },
  {
    id: "el_004",
    category: "electronics",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What is the purpose of a Pull-Down resistor on a microcontroller digital input pin connected to a push button?",
      bn: "পুশ বাটনের সাথে যুক্ত মাইক্রোকন্ট্রোলারের ডিজিটাল ইনপুট পিনে কেন Pull-Down রেজিস্টর ব্যবহার করা হয়?"
    },
    code: "",
    options: {
      en: [
        "To keep the pin cleanly at LOW (0V) when the button is not pressed, preventing floating noise",
        "To increase the output voltage of the pin",
        "To protect the push button from overheating",
        "To make the button work wirelessly"
      ],
      bn: [
        "বাটন চাপা না থাকলে পিনটিকে নিশ্চিতভাবে LOW (0V) অবস্থায় রাখতে এবং ফ্লোটিং নয়েজ দূর করতে",
        "পিনের আউটপুট ভোল্টেজ বাড়ানোর জন্য",
        "পুশ বাটনকে গরম হওয়া থেকে বাঁচাতে",
        "বাটনটিকে ওয়্যারলেসভাবে কাজ করানোর জন্য"
      ]
    },
    answer: 0,
    explanation: {
      en: "Without a pull-down (or pull-up) resistor, an unpressed button leaves the input pin 'floating' like an antenna, picking up random electrical noise and causing false HIGH/LOW readings.",
      bn: "Pull-down বা Pull-up রেজিস্টর না থাকলে বাটন ছেড়ে দেওয়া অবস্থায় ইনপুট পিনটি অ্যান্টেনার মতো 'ফ্লোটিং' অবস্থায় থাকে এবং আশপাশের ইলেকট্রিক্যাল নয়েজ ধরে ভুলভাল HIGH/LOW সিগন্যাল রিড করে।"
    }
  },
  {
    id: "el_005",
    category: "electronics",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "In an ideal step-down transformer with 1000 primary turns and 100 secondary turns, if 220V AC is applied to the primary, what is the secondary voltage?",
      bn: "একটি আদর্শ স্টেপ-ডাউন ট্রান্সফরমারের প্রাইমারি প্যাঁচ সংখ্যা 1000 এবং সেকেন্ডারি প্যাঁচ সংখ্যা 100। প্রাইমারিতে 220V AC দিলে সেকেন্ডারি ভোল্টেজ কত হবে?"
    },
    code: "",
    options: {
      en: ["2200 V", "22 V", "110 V", "2.2 V"],
      bn: ["2200 V", "22 V", "110 V", "2.2 V"]
    },
    answer: 1,
    explanation: {
      en: "Transformer voltage ratio equals the turns ratio: Vs / Vp = Ns / Np. Here, Vs = 220 × (100 / 1000) = 22V AC.",
      bn: "ট্রান্সফরমারের ভোল্টেজ অনুপাত প্যাঁচ সংখ্যার অনুপাতের সমান: Vs / Vp = Ns / Np। এখানে, Vs = 220 × (100 / 1000) = 22V AC।"
    }
  },

  // ================= C / C++ =================
  {
    id: "cpp_001",
    category: "cpp",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What does this C code print?",
      bn: "নিচের C প্রোগ্রামটির আউটপুট কী হবে?"
    },
    code: "#include &lt;stdio.h&gt;\nint main() {\n    int arr[] = {10, 20, 30, 40};\n    int *p = arr;\n    printf(\"%d\", *(p + 2));\n    return 0;\n}",
    options: {
      en: ["10", "12", "30", "20"],
      bn: ["10", "12", "30", "20"]
    },
    answer: 2,
    explanation: {
      en: "'p' points to arr[0] (10). Adding 2 to the pointer advances it by 2 integer elements to arr[2], and dereferencing *(p + 2) gives 30.",
      bn: "পয়েন্টার 'p' শুরুতে arr[0] (10)-কে নির্দেশ করে। (p + 2) করলে এটি মেমোরিতে ২ ঘর এগিয়ে arr[2]-তে যায় এবং *(p + 2) এর মাধ্যমে 30 প্রিন্ট করে।"
    }
  },
  {
    id: "cpp_002",
    category: "cpp",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "In Arduino / embedded C programming, why is the 'volatile' keyword used for a variable modified inside an Interrupt Service Routine (ISR)?",
      bn: "Arduino বা এম্বেডেড C প্রোগ্রামিংয়ে Interrupt (ISR)-এর ভেতরে পরিবর্তিত ভেরিয়েবলের আগে কেন 'volatile' কীওয়ার্ড ব্যবহার করা হয়?"
    },
    code: "volatile bool buttonPressed = false;",
    options: {
      en: [
        "To save the variable permanently in EEPROM",
        "To tell the compiler not to optimize away reads, ensuring it always fetches the latest value from RAM",
        "To make the variable accessible only inside main()",
        "To double the variable's memory size"
      ],
      bn: [
        "ভেরিয়েবলটি স্থায়ীভাবে EEPROM-এ সেভ রাখার জন্য",
        "কম্পাইলারকে অপ্টিমাইজ করতে নিষেধ করা, যাতে প্রতিবার সরাসরি RAM থেকে সর্বশেষ মান রিড করে",
        "ভেরিয়েবলটি শুধুমাত্র main() ফাংশনের ভেতরে ব্যবহারের জন্য",
        "ভেরিয়েবলের মেমোরি সাইজ দ্বিগুণ করার জন্য"
      ]
    },
    answer: 1,
    explanation: {
      en: "Without 'volatile', the compiler may cache the variable in a CPU register assuming normal code never changes it—causing the main loop to miss updates made by an interrupt.",
      bn: "'volatile' না লিখলে কম্পাইলার ভেরিয়েবলের মান CPU রেজিস্টারে ক্যাশ করে রাখে, ফলে ইন্টারাপ্ট (ISR) মান পরিবর্তন করলেও main লুপ সেই নতুন মান বুঝতে পারে না।"
    }
  },
  {
    id: "cpp_003",
    category: "cpp",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "What will be the output of the following bitwise left-shift operation in C++?",
      bn: "নিচের C++ বিটওয়াইজ লেফট-শিফট অপারেশনটির আউটপুট কত হবে?"
    },
    code: "#include &lt;iostream&gt;\nusing namespace std;\nint main() {\n    int a = 5;       // 0101 in binary\n    int b = a &lt;&lt; 2;  // Left shift by 2\n    cout &lt;&lt; b;\n    return 0;\n}",
    options: {
      en: ["7", "10", "20", "1"],
      bn: ["7", "10", "20", "1"]
    },
    answer: 2,
    explanation: {
      en: "Left-shifting an integer by n bits multiplies it by 2^n. Here, 5 << 2 = 5 × 2² = 5 × 4 = 20 (binary 10100).",
      bn: "কোনো সংখ্যাকে n বিট বামে শিফট (<<) করলে তা 2^n দিয়ে গুণ হয়। এখানে 5 << 2 = 5 × 2² = 5 × 4 = 20।"
    }
  },
  {
    id: "cpp_004",
    category: "cpp",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What is the output of this C loop using 'continue'?",
      bn: "'continue' স্টেটমেন্ট ব্যবহার করা নিচের লুপটির আউটপুট কত হবে?"
    },
    code: "int sum = 0;\nfor(int i = 1; i &lt;= 4; i++) {\n    if(i == 3) continue;\n    sum += i;\n}\nprintf(\"%d\", sum);",
    options: {
      en: ["10", "7", "3", "6"],
      bn: ["10", "7", "3", "6"]
    },
    answer: 1,
    explanation: {
      en: "When i = 3, 'continue' skips adding 3 to sum. So sum = 1 + 2 + 4 = 7.",
      bn: "যখন i = 3 হয়, তখন 'continue' নিচের লাইন স্কিপ করে পরের ধাপে চলে যায়। তাই sum = 1 + 2 + 4 = 7 হয়।"
    }
  },
  {
    id: "cpp_005",
    category: "cpp",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "In C++, what is the key advantage of passing an argument by reference (&)?",
      bn: "C++ প্রোগ্রামিংয়ে ফাংশনে রেফারেন্স (&) দিয়ে আর্গুমেন্ট পাস করার প্রধান সুবিধা কী?"
    },
    code: "void update(int &amp;val) { val += 10; }",
    options: {
      en: [
        "It creates a duplicate copy of the variable in RAM",
        "It allows the function to modify the original variable directly without copying extra memory",
        "It only works with global variables",
        "It converts integers into floating-point numbers"
      ],
      bn: [
        "এটি RAM-এ ভেরিয়েবলের একটি ডুপ্লিকেট কপি তৈরি করে",
        "অতিরিক্ত মেমোরি কপি না করেই ফাংশনের ভেতর থেকে মূল ভেরিয়েবলের মান সরাসরি পরিবর্তন করা যায়",
        "এটি শুধুমাত্র গ্লোবাল ভেরিয়েবলের ক্ষেত্রে কাজ করে",
        "এটি ইন্টিজারকে ফ্লোটিং-পয়েন্ট সংখ্যায় রূপান্তর করে"
      ]
    },
    answer: 1,
    explanation: {
      en: "Passing by reference (&) passes an alias to the original variable in memory—avoiding extra RAM copying and allowing direct modification.",
      bn: "রেফারেন্স (&) দিয়ে পাস করলে মূল ভেরিয়েবলের মেমোরি ঠিকানাই ব্যবহৃত হয়, ফলে নতুন কপি তৈরি না হয়েই মূল মান আপডেট হয়।"
    }
  },

  // ================= PYTHON =================
  {
    id: "py_001",
    category: "python",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What will be the output of the following Python list slicing code?",
      bn: "নিচের Python লিস্ট স্লাইসিং কোডটির আউটপুট কী হবে?"
    },
    code: "nums = [10, 20, 30, 40, 50]\nprint(nums[1:4])",
    options: {
      en: [
        "[10, 20, 30, 40]",
        "[20, 30, 40]",
        "[20, 30, 40, 50]",
        "[10, 20, 30]"
      ],
      bn: [
        "[10, 20, 30, 40]",
        "[20, 30, 40]",
        "[20, 30, 40, 50]",
        "[10, 20, 30]"
      ]
    },
    answer: 1,
    explanation: {
      en: "In Python slicing [start:stop], 'start' index (1 → 20) is inclusive, while 'stop' index (4 → 50) is exclusive. So it extracts indices 1, 2, and 3: [20, 30, 40].",
      bn: "Python স্লাইসিং [start:stop]-এ শুরুর ইনডেক্স (1 অর্থাৎ 20) অন্তর্ভুক্ত থাকে, কিন্তু শেষের ইনডেক্স (4 অর্থাৎ 50)-এর ঠিক আগ পর্যন্ত নেয়। তাই [20, 30, 40] প্রিন্ট হবে।"
    }
  },
  {
    id: "py_002",
    category: "python",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What is the difference between '/' and '//' operators in Python 3?",
      bn: "Python 3-তে '/' এবং '//' অপারেটরের মধ্যে মূল পার্থক্য কী?"
    },
    code: "print(7 / 2, 7 // 2)",
    options: {
      en: [
        "Both return 3",
        "'/' performs true float division (3.5), while '//' performs floor integer division (3)",
        "'//' calculates remainder, while '/' calculates power",
        "'//' causes a syntax error in Python 3"
      ],
      bn: [
        "দুটিই 3 রিটার্ন করে",
        "'/' দশমিকসহ ভাগফল (3.5) দেয়, আর '//' পূর্ণসংখ্যার ফ্লোর ভাগফল (3) দেয়",
        "'//' ভাগশেষ বের করে এবং '/' পাওয়ার বের করে",
        "Python 3-তে '//' সিনট্যাক্স এরর দেয়"
      ]
    },
    answer: 1,
    explanation: {
      en: "In Python 3, single slash '/' always returns a float (7 / 2 = 3.5), whereas double slash '//' discards the fractional part and returns the floor value (7 // 2 = 3).",
      bn: "Python 3-তে '/' সবসময় দশমিকসহ ফ্লোট মান (3.5) দেয়, অন্যদিকে '//' দশমিক অংশ বাদ দিয়ে পূর্ণসংখ্যার ভাগফল (3) দেয়।"
    }
  },
  {
    id: "py_003",
    category: "python",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "What does this Python code print when modifying a list reference?",
      bn: "নিচের Python কোডটির আউটপুট কী হবে?"
    },
    code: "a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)",
    options: {
      en: [
        "[1, 2, 3]",
        "[1, 2, 3, 4]",
        "[4]",
        "Error: list cannot be modified"
      ],
      bn: [
        "[1, 2, 3]",
        "[1, 2, 3, 4]",
        "[4]",
        "Error: লিস্ট পরিবর্তন করা যাবে না"
      ]
    },
    answer: 1,
    explanation: {
      en: "In Python, 'b = a' does not copy the list; both 'a' and 'b' point to the exact same list object in memory. Appending 4 to 'b' also updates 'a'. Use 'b = a.copy()' to make an independent copy.",
      bn: "Python-এ 'b = a' লিখলে নতুন লিস্ট কপি হয় না, বরং a এবং b মেমোরির একই লিস্টকে নির্দেশ করে। তাই b-তে 4 যোগ করলে a-ও পরিবর্তিত হয়ে [1, 2, 3, 4] হয়ে যায়।"
    }
  },
  {
    id: "py_004",
    category: "python",
    difficulty: { en: "INTERMEDIATE", bn: "মাঝারি" },
    question: {
      en: "Why is dict.get('key') often preferred over dict['key'] in Python?",
      bn: "Python ডিকশনারিতে dict['key']-এর পরিবর্তে অনেক সময় dict.get('key') ব্যবহার করা হয় কেন?"
    },
    code: "sensor = {'temp': 28.5}\nprint(sensor.get('humidity', 0))",
    options: {
      en: [
        "dict.get() deletes the key after reading it",
        "dict.get() safely returns None (or a default value) instead of crashing with a KeyError if the key is missing",
        "dict['key'] only works with numbers",
        "dict.get() sorts the dictionary automatically"
      ],
      bn: [
        "dict.get() মান পড়ার পর কী-টি মুছে ফেলে",
        "কী (key) না থাকলে প্রোগ্রাম ক্র্যাশ (KeyError) না করে নিরাপদে None বা ডিফল্ট মান রিটার্ন করে",
        "dict['key'] শুধুমাত্র সংখ্যার ক্ষেত্রে কাজ করে",
        "dict.get() ডিকশনারিকে স্বয়ংক্রিয়ভাবে সাজিয়ে দেয়"
      ]
    },
    answer: 1,
    explanation: {
      en: "Accessing a non-existent key with square brackets raises a KeyError and stops the program. Using .get('key', default) prevents crashes cleanly.",
      bn: "থার্ড ব্র্যাকেট দিয়ে অনুপস্থিত কী খুঁজলে KeyError হয়ে প্রোগ্রাম বন্ধ হয়ে যায়, কিন্তু .get() ব্যবহার করলে নিরাপদে ডিফল্ট মান পাওয়া যায়।"
    }
  },
  {
    id: "py_005",
    category: "python",
    difficulty: { en: "BASIC", bn: "বেসিক" },
    question: {
      en: "What will be the output of this Python list comprehension?",
      bn: "নিচের Python লিস্ট কম্প্রিহেনশন কোডটির আউটপুট কী হবে?"
    },
    code: "res = [x * 2 for x in range(4) if x % 2 == 1]\nprint(res)",
    options: {
      en: [
        "[0, 2, 4, 6]",
        "[2, 6]",
        "[1, 3]",
        "[0, 4]"
      ],
      bn: [
        "[0, 2, 4, 6]",
        "[2, 6]",
        "[1, 3]",
        "[0, 4]"
      ]
    },
    answer: 1,
    explanation: {
      en: "range(4) produces 0, 1, 2, 3. The condition 'if x % 2 == 1' keeps only odd numbers (1 and 3). Multiplying each by 2 gives [2, 6].",
      bn: "range(4) থেকে 0, 1, 2, 3 পাওয়া যায়। 'if x % 2 == 1' শর্তে শুধু বিজোড় সংখ্যা 1 এবং 3 নির্বাচিত হয়, এবং 2 দিয়ে গুণ হয়ে [2, 6] তৈরি করে।"
    }
  }
];
