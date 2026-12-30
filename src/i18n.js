// UI strings for Arabic (default, RTL), French and English.
// Study content itself (modules, lessons, questions) is authored in Arabic;
// admins can add translated content through the admin panel.
export const LANGS = [
  { id: 'ar', label: 'العربية', dir: 'rtl' },
  { id: 'fr', label: 'Français', dir: 'ltr' },
  { id: 'en', label: 'English', dir: 'ltr' },
];

const dict = {
  home: { ar: 'الرئيسية', fr: 'Accueil', en: 'Home' },
  departments: { ar: 'الأقسام والتخصصات', fr: 'Départements', en: 'Departments' },
  modules: { ar: 'المقاييس', fr: 'Modules', en: 'Modules' },
  lectures: { ar: 'المحاضرات', fr: 'Cours', en: 'Lectures' },
  tests: { ar: 'الاختبارات', fr: 'Tests', en: 'Tests' },
  library: { ar: 'المكتبة الجامعية', fr: 'Bibliothèque', en: 'Library' },
  ai: { ar: 'مساعد الذكاء الاصطناعي', fr: 'Assistant IA', en: 'AI Assistant' },
  community: { ar: 'المجتمع الطلابي', fr: 'Communauté', en: 'Community' },
  shared: { ar: 'ملفات ودروس الطلبة', fr: 'Fichiers et cours des étudiants', en: 'Student files & lessons' },
  account: { ar: 'حسابي', fr: 'Mon compte', en: 'My account' },
  myLibrary: { ar: 'مكتبتي', fr: 'Ma bibliothèque', en: 'My library' },
  summaries: { ar: 'تنظيم الملخصات', fr: 'Mes résumés', en: 'Summaries' },
  dhikr: { ar: 'التسبيح والاستغفار', fr: 'Tasbih et istighfar', en: 'Tasbih & istighfar' },
  calculator: { ar: 'حاسبة المعدل', fr: 'Calcul de moyenne', en: 'Average calculator' },
  progress: { ar: 'متابعة التقدم', fr: 'Suivi de progression', en: 'Progress tracking' },
  focus: { ar: 'مؤقت التركيز', fr: 'Minuteur de concentration', en: 'Focus timer' },
  thesis: { ar: 'مساعدة المذكرة', fr: 'Aide au mémoire', en: 'Thesis help' },
  scan: { ar: 'تصوير الدروس PDF', fr: 'Scanner en PDF', en: 'Scan lessons to PDF' },
  accessibility: { ar: 'دعم الإعاقة البصرية', fr: 'Accessibilité visuelle', en: 'Visual accessibility' },
  admin: { ar: 'الإدارة', fr: 'Administration', en: 'Admin' },
  login: { ar: 'تسجيل الدخول', fr: 'Se connecter', en: 'Log in' },
  register: { ar: 'إنشاء حساب', fr: "S'inscrire", en: 'Register' },
  logout: { ar: 'تسجيل الخروج', fr: 'Se déconnecter', en: 'Log out' },
  search: { ar: 'ابحث…', fr: 'Rechercher…', en: 'Search…' },
  level: { ar: 'المستوى', fr: 'Niveau', en: 'Level' },
  semester: { ar: 'السداسي', fr: 'Semestre', en: 'Semester' },
  department: { ar: 'القسم', fr: 'Département', en: 'Department' },
  specialty: { ar: 'التخصص', fr: 'Spécialité', en: 'Specialty' },
  university: { ar: 'الجامعة', fr: 'Université', en: 'University' },
  questions: { ar: 'سؤال', fr: 'questions', en: 'questions' },
  startTest: { ar: 'ابدأ الاختبار', fr: 'Commencer le test', en: 'Start test' },
  save: { ar: 'حفظ', fr: 'Enregistrer', en: 'Save' },
  cancel: { ar: 'إلغاء', fr: 'Annuler', en: 'Cancel' },
  delete: { ar: 'حذف', fr: 'Supprimer', en: 'Delete' },
  edit: { ar: 'تعديل', fr: 'Modifier', en: 'Edit' },
  add: { ar: 'إضافة', fr: 'Ajouter', en: 'Add' },
  publish: { ar: 'نشر', fr: 'Publier', en: 'Publish' },
  download: { ar: 'تحميل', fr: 'Télécharger', en: 'Download' },
  localMode: {
    ar: 'وضع محلي: البيانات محفوظة على هذا الجهاز فقط حتى يتم ربط Supabase.',
    fr: 'Mode local : données sur cet appareil uniquement jusqu’à la connexion à Supabase.',
    en: 'Local mode: data stays on this device until Supabase is connected.',
  },
  cloudMode: { ar: 'متصل بالسحابة (Supabase)', fr: 'Connecté au cloud (Supabase)', en: 'Connected to cloud (Supabase)' },
  tagline: {
    ar: 'المنصة الرقمية الجامعية لطلبة العلوم الاقتصادية والتجارية وعلوم التسيير والمحاسبة والمالية',
    fr: 'La plateforme universitaire des étudiants en sciences économiques, commerciales, de gestion, comptabilité et finance',
    en: 'The digital university platform for economics, commerce, management, accounting and finance students',
  },
};

export const t = (lang, key) => dict[key]?.[lang] || dict[key]?.ar || key;
