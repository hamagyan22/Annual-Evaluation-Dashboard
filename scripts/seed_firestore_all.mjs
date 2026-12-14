import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const firebaseConfig = {
  apiKey: "AIzaSyBkCe1NSF5yJw0-OCDaU6tcI3otd7qkux0",
  authDomain: "fib-annual-evaluation.firebaseapp.com",
  projectId: "fib-annual-evaluation",
  storageBucket: "fib-annual-evaluation.firebasestorage.app",
  messagingSenderId: "867325856122",
  appId: "1:867325856122:web:1e25ebdbfd0bcd0973aec3",
  measurementId: "G-MQZCTTP85R"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// PBKDF2-SHA256 hash matching src/lib/authSecurity.ts
function hashPasswordPBKDF2(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex");
  return `pbkdf2_v1$${salt}$${derived}`;
}

async function seed() {
  console.log("Reading generated data...");
  const deptsPath = path.resolve("C:/Users/fib/.gemini/antigravity/brain/08bc48dc-ac0e-4cfa-b66f-52dbbdc7b5e5/scratch/generated_departments.json");
  const empsPath = path.resolve("C:/Users/fib/.gemini/antigravity/brain/08bc48dc-ac0e-4cfa-b66f-52dbbdc7b5e5/scratch/generated_employees.json");

  const departments = JSON.parse(fs.readFileSync(deptsPath, "utf-8"));
  const employees = JSON.parse(fs.readFileSync(empsPath, "utf-8"));

  console.log(`Loaded ${departments.length} departments and ${employees.length} employees.`);

  // 1. Seed annual_evaluations/config_roster_and_criteria
  const configRef = doc(db, "annual_evaluations", "config_roster_and_criteria");
  const existingConfig = await getDoc(configRef);
  let criteria = [];
  if (existingConfig.exists()) {
    criteria = existingConfig.data().criteria || [];
  }

  const DEFAULT_SECTIONS = [
    {
      id: "kpi",
      title: "Department KPI Evaluation",
      titleAr: "تقييم مؤشرات الأداء للقسم (KPIs)",
      description: "Department operational and performance metrics evaluation (Rate 1 to 5).",
      order: 1
    },
    {
      id: "competencies",
      title: "Bank Core Competencies Evaluation",
      titleAr: "تقييم الكفاءات الجوهرية للمصرف",
      description: "Assessment of bank core competencies and institutional behaviors (Rate 1 to 5).",
      order: 2
    }
  ];

  console.log("Writing config document to Firestore...");
  await setDoc(configRef, {
    is_clean_slate_v5: true,
    departments,
    employees,
    criteria,
    sections: DEFAULT_SECTIONS,
    deletedEmployeeNames: [],
    deletedDepartmentIds: [],
    deletedCriteriaIds: [],
    updatedAt: new Date().toISOString()
  });
  console.log("Successfully seeded annual_evaluations/config_roster_and_criteria!");

  // 2. Seed manager & admin accounts
  console.log("Creating/updating manager & admin accounts in 'users' collection...");

  const managers = [
    { nameEn: "Mohammed Dlshad", nameAr: "محمد دلشاد", email: "mohammed.dlshad0@gmail.com", role: "admin", deptEn: "Contact Center", deptAr: "مركز الاتصال", defaultPwd: "Admin@2026" },
    { nameEn: "Omer Ayad Hamdi", nameAr: "عمر اياد حمدي", email: "omar.ayad@fib.iq", role: "admin", deptEn: "Human Resources", deptAr: "الموارد البشرية" },
    { nameEn: "Omer Ayad Hamdi", nameAr: "عمر اياد حمدي", email: "omer.ayad@fib.iq", role: "admin", deptEn: "Human Resources", deptAr: "الموارد البشرية" },
    { nameEn: "Ali Mohammed Hassan Al-Ameli", nameAr: "علي محمد حسن العاملي", email: "ali.al-ameli@fib.iq", role: "chief", deptEn: "Executive Management", deptAr: "الادارة" },
    { nameEn: "Rafid Mohammed Ridha", nameAr: "رافد محمد رضا", email: "rafid.mohammed@fib.iq", role: "manager", deptEn: "Information Security", deptAr: "أمن المعلومات" },
    { nameEn: "Mohammed Sirwan Mohammed", nameAr: "محمد سيروان محمد", email: "mohammed.sirwan@fib.iq", role: "tl", deptEn: "Information Security", deptAr: "أمن المعلومات" },
    { nameEn: "Jalal Mahmoud Salih Burghol", nameAr: "جلال محمود صالح برغل", email: "jalal.burghol@fib.iq", role: "manager", deptEn: "Contact Center", deptAr: "مركز الاتصال" },
    { nameEn: "Idris Salih Mohammed Ameen", nameAr: "ادريس صالح محمد امين", email: "idris.salih@fib.iq", role: "manager", deptEn: "Commercial", deptAr: "التجاري" },
    { nameEn: "Adnan Ahmed Abdo Zakariya", nameAr: "عدنان احمد عبده زكريا", email: "adnan.ahmed@fib.iq", role: "manager", deptEn: "Operations", deptAr: "العمليات" },
    { nameEn: "Abdulrahman Tahir Abdullah", nameAr: "عبدالرحمن طاهر عبدالله", email: "abdulrahman.tahir@fib.iq", role: "manager", deptEn: "Information Technology", deptAr: "تقنية المعلومات" },
    { nameEn: "Nouraldeen Ali Abbas", nameAr: "نور الدين علي عباس", email: "nouraldeen.ali@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Ahmed Ali Hussein", nameAr: "احمد علي حسين", email: "ahmed.ali@fib.iq", role: "manager", deptEn: "Sales", deptAr: "المبيعات" },
    { nameEn: "Reem Mehdi Ali", nameAr: "ريم مهدي علي", email: "reem.mehdi@fib.iq", role: "manager", deptEn: "AML / CFT Compliance", deptAr: "الابلاغ عن غسل الاموال وتمويل الارهاب" },
    { nameEn: "Yousif Nizar Tariq", nameAr: "يوسف نزار طارق", email: "yousif.nizar@fib.iq", role: "manager", deptEn: "Engineering & Administration", deptAr: "الهندسية والادارية" },
    { nameEn: "Hazim Al-Tamimi", nameAr: "حازم التميمي", email: "hazim.altamimi@fib.iq", role: "manager", deptEn: "Finance", deptAr: "المالية" },
    { nameEn: "Lihat Attar Sadraldeen", nameAr: "ليهات عطار صدر الدين", email: "lihat.attar@fib.iq", role: "manager", deptEn: "Electronic Payment", deptAr: "الدفع الالكتروني" },
    { nameEn: "Abdulrahman Hisham Adnan Al-Hayek", nameAr: "عبدالرحمن هشام عدنان الحايك", email: "abdulrahman.alhayek@fib.iq", role: "manager", deptEn: "Sharia & Regulatory Compliance", deptAr: "الامتثال الشرعي ومراقبة الامتثال" },
    { nameEn: "Dedan Diler Ali", nameAr: "ديدن دلير علي", email: "dedan.diler@fib.iq", role: "manager", deptEn: "Legal Department", deptAr: "القانوني" },
    { nameEn: "Ahmed Abdulrahman Al-Qawaela", nameAr: "احمد عبدالرحمن القواعلة", email: "ahmed.alqawaela@fib.iq", role: "manager", deptEn: "Internal Sharia Audit & Control", deptAr: "الرقابة والتدقيق الشرعي الداخلي" },
    { nameEn: "Wael Abbas Farman Al-Qadi", nameAr: "وائل عباس فرمان القاضي", email: "wael.alqadi@fib.iq", role: "manager", deptEn: "Project Management", deptAr: "ادارة المشاريع" },
    { nameEn: "Sepan Adil Mustafa", nameAr: "سيبان عادل مصطفى", email: "sepan.adil@fib.iq", role: "manager", deptEn: "Marketing", deptAr: "التسويق" },
    { nameEn: "Ruaa Mowafaq Talib", nameAr: "رؤى موفق طالب", email: "ruaa.mowafaq@fib.iq", role: "manager", deptEn: "Financial Inclusion", deptAr: "الشمول المالي" },
    { nameEn: "Mohammed Adil Hashim", nameAr: "محمد عادل هاشم", email: "mohammed.adil@fib.iq", role: "manager", deptEn: "Treasury & Investment", deptAr: "الخزينة والاستثمار والمؤسسات المالية" },
    { nameEn: "Anfal Salman Dawood", nameAr: "انفال سلمان داود", email: "anfal.salman@fib.iq", role: "manager", deptEn: "Risk Management", deptAr: "ادارة المخاطر" },
    { nameEn: "Nisreen Sattar Barani", nameAr: "نسرين ستار باراني", email: "nisreen.sattar@fib.iq", role: "manager", deptEn: "Quality & Institutional Development", deptAr: "ادارة الجودة والتطوير المؤسسي" },
    { nameEn: "Zainab Abdulamir Kadhim", nameAr: "زينب عبدالامير كاظم", email: "zainab.abdalamir@fib.iq", role: "manager", deptEn: "Credit", deptAr: "الائتمان" },
    { nameEn: "Leena Yaseen Abd", nameAr: "لينه ياسين عبد", email: "leena.yaseen@fib.iq", role: "manager", deptEn: "Public Relations & VIP Services", deptAr: "العلاقات العامة وخدمة كبار العملاء" },
    { nameEn: "Yasar Abdulqader Hamad Al-Shawawreh", nameAr: "يسار عبدالقادر حمد الشواوره", email: "yasar.alshawawreh@fib.iq", role: "manager", deptEn: "Corporate Banking", deptAr: "الشركات" },
    // 10 Branch Managers
    { nameEn: "Mustafa Khidhir Abbas", nameAr: "مصطفى خضر عباس", email: "mustafa.khodr@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Mohammed Akram Saleem", nameAr: "محمد اكرم سليم", email: "mohammed.akram@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Karwan Salim Mohammed Saleem", nameAr: "كاروان سالم محمد سليم", email: "karwan.salim@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Rozh Mansoor Anwar", nameAr: "روژ منصور انور", email: "rozh.mansoor@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Asmaa Samir Mahmoud", nameAr: "اسماء سمير محمود", email: "asmaa.samir@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Muna Abdulhassan Jabr", nameAr: "منى عبدالحسن جبر", email: "muna.abdulhassan@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Zainab Raad Hanoon", nameAr: "زينب رعد حنون", email: "zainab.raad@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Shahad Kareem Kamil", nameAr: "شهد كريم كامل", email: "shahad.kareem@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Walaa Hassan Ali", nameAr: "ولاء حسن علي", email: "walaa.hassan@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
    { nameEn: "Ali Abbas Makki", nameAr: "علي عباس مكي", email: "ali.abbas@fib.iq", role: "manager", deptEn: "Branch Management", deptAr: "ادارة الفروع" },
  ];

  const nowIso = new Date().toISOString();

  for (const m of managers) {
    const cleanEmail = m.email.toLowerCase().trim();
    const docId = "user_" + cleanEmail.replace(/[^a-z0-9]/gi, "_");
    const userRef = doc(db, "users", docId);
    const existingSnap = await getDoc(userRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const existingHash = existingData?.passwordHash;
    const finalPasswordHash = existingHash && typeof existingHash === "string" && existingHash.length >= 64
      ? existingHash
      : hashPasswordPBKDF2(m.defaultPwd || "FIB@2026");

    await setDoc(userRef, {
      email: cleanEmail,
      name: m.nameEn,
      agent_name: m.nameEn,
      nameEn: m.nameEn,
      nameAr: m.nameAr,
      role: m.role,
      department: m.deptEn,
      departmentAr: m.deptAr,
      team: m.deptEn,
      passwordHash: finalPasswordHash,
      passwordSetAt: existingData?.passwordSetAt || nowIso,
      status: "active",
      updatedAt: nowIso
    }, { merge: true });
    console.log(`  Created/updated user: ${m.nameEn} (${cleanEmail}) [${m.role}]${existingHash ? " (preserved existing pwd)" : " (initialized PBKDF2)"}`);
  }

  // Ensure Jalal's invitation isn't left pointing to 'ahmed test'
  await setDoc(doc(db, "invitations", "inv_jalal_burghol_fib_iq"), {
    email: "jalal.burghol@fib.iq",
    name: "Jalal Mahmoud Salih Burghol",
    role: "manager",
    department: "Contact Center",
    team: "Contact Center",
    status: "accepted",
    acceptedAt: nowIso
  }, { merge: true });

  console.log("All Firestore seeding completed successfully!");
}

seed().then(() => process.exit(0)).catch(err => {
  console.error("Seeding error:", err);
  process.exit(1);
});
