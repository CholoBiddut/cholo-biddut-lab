// Tumi ekhane nije notun question add korte parbe (just copy-paste one object block).
const QUESTION_BANK = [
  {
    id: "el_001",
    category: "electronics",
    difficulty: "BASIC",
    question: "Why is a Flyback (Freewheeling) Diode connected in parallel across a relay coil or DC motor?",
    code: "",
    options: [
      "To increase the speed of the motor",
      "To protect the switching transistor/Arduino pin from high reverse voltage spikes when power turns off",
      "To convert AC voltage into pure DC voltage",
      "To reduce the resistance of the coil"
    ],
    answer: 1,
    explanation: "Inductive loads like relay coils store magnetic energy. When power suddenly turns off, the collapsing magnetic field creates a high reverse voltage spike (L × di/dt). Without a flyback diode, this spike can destroy your MOSFET, transistor, or microcontroller pin."
  },
  {
    id: "el_002",
    category: "electronics",
    difficulty: "BASIC",
    question: "What happens if you connect an LED directly across a 5V power supply without a series current-limiting resistor?",
    code: "",
    options: [
      "The LED glows dimly",
      "The LED blinks automatically",
      "Excessive current flows through the LED and burns it out almost instantly",
      "Nothing happens, it works normally"
    ],
    answer: 2,
    explanation: "Once the supply voltage exceeds an LED's forward voltage (~2V–3.2V), its internal resistance drops near zero. Without a series resistor to limit the current (typically to 10–20 mA), huge current rushes through and destroys the LED junction."
  },
  {
    id: "el_003",
    category: "electronics",
    difficulty: "INTERMEDIATE",
    question: "Why are small 100nF (0.1μF) ceramic decoupling capacitors placed right next to the VCC and GND pins of an IC or microcontroller?",
    code: "",
    options: [
      "To store enough energy to run the IC for hours without a battery",
      "To filter out high-frequency voltage noise and supply instant current spikes during fast switching",
      "To step down 12V to 5V",
      "To act as a fuse during short circuits"
    ],
    answer: 1,
    explanation: "Digital ICs switch millions of times per second, causing tiny sudden current demands. Without a decoupling capacitor close to the power pins, trace inductance causes voltage dips and noise that can make the microcontroller reset or glitch."
  },
  {
    id: "el_004",
    category: "electronics",
    difficulty: "BASIC",
    question: "What is the primary purpose of a Pull-Down resistor on a microcontroller digital input pin connected to a push button?",
    code: "",
    options: [
      "To keep the pin cleanly at LOW (0V) when the button is not pressed, preventing floating noise",
      "To increase the output voltage of the pin",
      "To protect the push button from overheating",
      "To make the button work wirelessly"
    ],
    answer: 0,
    explanation: "Without a pull-down (or pull-up) resistor, an unpressed button leaves the input pin 'floating' like an antenna, picking up random electrical noise and causing false HIGH/LOW readings."
  },
  {
    id: "el_005",
    category: "electronics",
    difficulty: "INTERMEDIATE",
    question: "In an ideal step-down transformer with 1000 primary turns and 100 secondary turns, if 220V AC is applied to the primary, what is the secondary voltage?",
    code: "",
    options: [
      "2200 V",
      "22 V",
      "110 V",
      "2.2 V"
    ],
    answer: 1,
    explanation: "Transformer voltage ratio equals the turns ratio: Vs / Vp = Ns / Np. Here, Vs = 220 × (100 / 1000) = 22V AC."
  },
  {
    id: "el_006",
    category: "electronics",
    difficulty: "INTERMEDIATE",
    question: "Which component allows current to flow in only one direction and is commonly used in bridge rectifiers?",
    code: "",
    options: [
      "Capacitor",
      "Potentiometer",
      "PN Junction Diode",
      "Inductor"
    ],
    answer: 2,
    explanation: "A PN junction diode conducts current easily when forward-biased and blocks current when reverse-biased, making it essential for converting AC into DC in rectifier circuits."
  },
  {
    id: "cpp_001",
    category: "cpp",
    difficulty: "BASIC",
    question: "What will be the output of the following C program?",
    code: "#include &lt;stdio.h&gt;\nint main() {\n    int x = 5;\n    printf(\"%d %d\", x++, ++x);\n    return 0;\n}",
    options: [
      "5 6",
      "6 7",
      "Undefined Behavior (depends on compiler evaluation order)",
      "5 5"
    ],
    answer: 2,
    explanation: "Modifying the same variable 'x' multiple times without a sequence point between function arguments causes Undefined Behavior in C/C++. Different compilers evaluate arguments in different orders."
  },
  {
    id: "cpp_002",
    category: "cpp",
    difficulty: "BASIC",
    question: "What does this C code print?",
    code: "#include &lt;stdio.h&gt;\nint main() {\n    int arr[] = {10, 20, 30, 40};\n    int *p = arr;\n    printf(\"%d\", *(p + 2));\n    return 0;\n}",
    options: [
      "10",
      "12",
      "30",
      "20"
    ],
    answer: 2,
    explanation: "'p' points to arr[0] (10). Adding 2 to the pointer advances it by 2 integer elements to arr[2], and dereferencing *(p + 2) gives 30."
  },
  {
    id: "cpp_003",
    category: "cpp",
    difficulty: "BASIC",
    question: "In Arduino / embedded C programming, why is the 'volatile' keyword used for a variable modified inside an Interrupt Service Routine (ISR)?",
    code: "volatile bool buttonPressed = false;",
    options: [
      "To save the variable permanently in EEPROM",
      "To tell the compiler not to optimize away reads, ensuring it always fetches the latest value from RAM",
      "To make the variable accessible only inside main()",
      "To double the variable's memory size"
    ],
    answer: 1,
    explanation: "Without 'volatile', the compiler may cache the variable in a CPU register assuming normal code never changes it—causing the main loop to miss updates made by an interrupt."
  },
  {
    id: "cpp_004",
    category: "cpp",
    difficulty: "INTERMEDIATE",
    question: "What will be the output of the following bitwise operation in C++?",
    code: "#include &lt;iostream&gt;\nusing namespace std;\nint main() {\n    int a = 5;       // 0101 in binary\n    int b = a &lt;&lt; 2;  // Left shift by 2\n    cout &lt;&lt; b;\n    return 0;\n}",
    options: [
      "7",
      "10",
      "20",
      "1"
    ],
    answer: 2,
    explanation: "Left-shifting an integer by n bits multiplies it by 2^n. Here, 5 << 2 = 5 × 2² = 5 × 4 = 20 (binary 10100)."
  },
  {
    id: "cpp_005",
    category: "cpp",
    difficulty: "BASIC",
    question: "What is the output of this loop?",
    code: "int sum = 0;\nfor(int i = 1; i &lt;= 4; i++) {\n    if(i == 3) continue;\n    sum += i;\n}\nprintf(\"%d\", sum);",
    options: [
      "10",
      "7",
      "3",
      "6"
    ],
    answer: 1,
    explanation: "When i = 3, 'continue' skips adding 3 to sum. So sum = 1 + 2 + 4 = 7."
  },
  {
    id: "cpp_006",
    category: "cpp",
    difficulty: "INTERMEDIATE",
    question: "In C++, what is the key difference between passing an argument by value vs passing by reference (&)?",
    code: "void update(int &amp;val) { val += 10; }",
    options: [
      "Pass by reference copies the entire variable, while pass by value does not",
      "Pass by reference allows the function to modify the original variable directly without copying",
      "Pass by value only works with pointers",
      "There is no difference in C++"
    ],
    answer: 1,
    explanation: "Passing by reference (&) passes an alias to the original variable in memory—avoiding extra RAM copying and allowing direct modification."
  }
];