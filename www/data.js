/* Seed database for طلبات كفر الشيخ وبلطيم */
window.TALABAT_SEED = {
  settings: {
    brandName: "طلبات كفر الشيخ وبلطيم",
    tagline: "أسرع توصيل في قلب الدلتا والمصيف",
    heroTitle: "اطلب أكلك ومقاضيك في دقائق من كفر الشيخ وبلطيم",
    heroSubtitle: "أشهر مطاعم المشويات والكريسبي والشاورما والسوبرماركت والصيدليات لحد باب بيتك أو شاليهك في المصيف.",
    supportPhone: "01001234567",
    defaultCommission: 12,
    adminPin: "1234",
    pinProtected: false
  },
  categories: [
    { id: "all", name: "الكل", image: "./assets/hero.jpg" },
    { id: "grills", name: "مشويات", image: "./assets/grills.jpg" },
    { id: "fried", name: "بروستد وكرسبي", image: "./assets/fried.jpg" },
    { id: "shawarma", name: "شاورما وسوري", image: "./assets/shawarma.jpg" },
    { id: "oriental", name: "أكلات شعبية", image: "./assets/oriental.jpg" },
    { id: "grocery", name: "سوبرماركت", image: "./assets/grocery.jpg" },
    { id: "desserts", name: "حلويات وكافيه", image: "./assets/desserts.jpg" },
    { id: "snacks", name: "وجبات وسناكس", image: "./assets/fries.jpg" }
  ],
  zones: [
    { id: "kfs-downtown", city: "كفر الشيخ", name: "وسط البلد والاستاد", fee: 15, minOrder: 60, eta: "25-35 دقيقة" },
    { id: "kfs-nabawy", city: "كفر الشيخ", name: "شارع النبوي المهندس", fee: 15, minOrder: 60, eta: "20-30 دقيقة" },
    { id: "kfs-taqseem2", city: "كفر الشيخ", name: "تقسيم 2 وتقسيم 4", fee: 18, minOrder: 70, eta: "25-35 دقيقة" },
    { id: "kfs-khalifa", city: "كفر الشيخ", name: "الخليفة المأمون", fee: 15, minOrder: 60, eta: "20-30 دقيقة" },
    { id: "kfs-sakha", city: "كفر الشيخ", name: "سخا والجامعة", fee: 20, minOrder: 80, eta: "30-40 دقيقة" },
    { id: "kfs-qantara", city: "كفر الشيخ", name: "حي القنطرة وسيدي طلحة", fee: 18, minOrder: 70, eta: "25-35 دقيقة" },
    { id: "blt-city", city: "بلطيم", name: "مدينة بلطيم المركز", fee: 15, minOrder: 60, eta: "20-30 دقيقة" },
    { id: "blt-fanar", city: "بلطيم", name: "مصيف بلطيم - الفنار", fee: 22, minOrder: 90, eta: "30-45 دقيقة" },
    { id: "blt-amal", city: "بلطيم", name: "مصيف بلطيم - الأمل", fee: 22, minOrder: 90, eta: "30-45 دقيقة" },
    { id: "blt-narges", city: "بلطيم", name: "مصيف بلطيم - النرجس", fee: 25, minOrder: 100, eta: "35-45 دقيقة" },
    { id: "blt-zahraa", city: "بلطيم", name: "مصيف بلطيم - الزهراء والشاطئ", fee: 25, minOrder: 100, eta: "35-50 دقيقة" }
  ],
  stores: [
    {
      id: "st-grills",
      name: "مشويات أولاد الحاج",
      category: "grills",
      cities: ["كفر الشيخ"],
      area: "وسط البلد - شارع الجيش",
      description: "كباب وكفتة وشيش طاووق على الفحم البلدي مع سلطات وطحينة وعيش سخن.",
      rating: 4.8,
      reviews: 412,
      eta: "30-40 دقيقة",
      deliveryFee: 15,
      minOrder: 80,
      commission: 12,
      promoText: "خصم 15% بالبروموكود KF15",
      isOpen: true,
      image: "./assets/grills.jpg",
      items: [
        { id: "m-101", name: "نصف كيلو كفتة ضاني مشوية", price: 185, desc: "يقدم مع أرز بسمتي وطحينة وسلطة خضراء وعيش بلدي", available: true },
        { id: "m-102", name: "وجبة كباب وكفتة ميكس", price: 240, desc: "قطع كباب بتلو وكفتة على الفحم مع بطاطس ومقبلات", available: true },
        { id: "m-103", name: "نصف فرخة مشوية على الفحم", price: 145, desc: "تتبيلة شرقية أصلية مع تومية وعيش وسلطة", available: true },
        { id: "m-104", name: "ساندوتش كفتة طحينة", price: 55, desc: "عيش بلدي طازج محشو كفتة مشوية وبقدونس", available: true }
      ]
    },
    {
      id: "st-fried",
      name: "كرسبي بلطيم بروست",
      category: "fried",
      cities: ["بلطيم", "كفر الشيخ"],
      area: "بلطيم - الشارع الرئيسي",
      description: "دجاج مقرمش طازج بالتتبيلة الخاصة مع كول سلو وبطاطس كرينكل وتومية.",
      rating: 4.7,
      reviews: 328,
      eta: "25-35 دقيقة",
      deliveryFee: 18,
      minOrder: 75,
      commission: 12,
      promoText: "وجبة عائلية موفرة",
      isOpen: true,
      image: "./assets/fried.jpg",
      items: [
        { id: "m-201", name: "بوكس كرسبي 4 قطع", price: 165, desc: "4 قطع بروستد مقرمش + بطاطس + كول سلو + تومية + عيش", available: true },
        { id: "m-202", name: "وجبة ستربس 6 قطع", price: 140, desc: "أصابع دجاج مقرمشة مع صوص شيدر وباربيكيو", available: true },
        { id: "m-203", name: "بوكس المصيف العائلي (12 قطعة)", price: 460, desc: "12 قطعة دجاج + 2 بطاطس عائلي + كول سلو + لتر بيبسي", available: true },
        { id: "m-204", name: "ساندوتش زنجر سوبريم", price: 85, desc: "دجاج حار مقرمش مع جبنة شيدر وخص ومايونيز", available: true }
      ]
    },
    {
      id: "st-shawarma",
      name: "شاورما الشام الأصلي",
      category: "shawarma",
      cities: ["كفر الشيخ", "بلطيم"],
      area: "كفر الشيخ - النبوي المهندس",
      description: "شاورما سوري دجاج ولحمة على السيخ مع مخلل وتومية كريمي وعيش صاج.",
      rating: 4.9,
      reviews: 590,
      eta: "20-30 دقيقة",
      deliveryFee: 15,
      minOrder: 50,
      commission: 10,
      promoText: "الأكثر طلباً اليوم",
      isOpen: true,
      image: "./assets/shawarma.jpg",
      items: [
        { id: "m-301", name: "ساندوتش شاورما دجاج عربي", price: 75, desc: "شاورما سوري محمصة مع بطاطس وتومية ومخلل", available: true },
        { id: "m-302", name: "وجبة فته شاورما دجاج", price: 130, desc: "أرز مبهر وعيش مقرمش وشاورما وتومية وصوص حار", available: true },
        { id: "m-303", name: "بوكس دبل شاورما لحمة", price: 195, desc: "2 ساندوتش شاورما لحمة + بطاطس + طحينة", available: true },
        { id: "m-304", name: "كريب شاورما ميكس جبن", price: 95, desc: "كريب محمص بحشوة شاورما وموتزاريلا وشيدر", available: true }
      ]
    },
    {
      id: "st-grocery",
      name: "هايبر النيل ماركت",
      category: "grocery",
      cities: ["كفر الشيخ", "بلطيم"],
      area: "تقسيم 2 / فرع مصيف بلطيم",
      description: "خضار وفواكه طازجة يومياً، ألبان، مخبوزات، مياه ومستلزمات البيت والمصيف.",
      rating: 4.6,
      reviews: 274,
      eta: "25-40 دقيقة",
      deliveryFee: 15,
      minOrder: 60,
      commission: 8,
      promoText: "توصيل مجاني فوق 200 ج.م",
      isOpen: true,
      image: "./assets/grocery.jpg",
      items: [
        { id: "m-401", name: "بوكس خضار طازج (4 كجم)", price: 120, desc: "طماطم + خيار + بطاطس + فلفل + ليمون طازج", available: true },
        { id: "m-402", name: "كرتونة مياه معدنية (12 زجاجة)", price: 95, desc: "زجاجات 1.5 لتر مناسبة للمنزل والمصيف", available: true },
        { id: "m-403", name: "لبن طبيعي كامل الدسم + بيض 15 بيضة", price: 145, desc: "لبن طازج مبستر مع طبق بيض بلدي", available: true },
        { id: "m-404", name: "خبز بلدي وفينو طازج عائلي", price: 40, desc: "مخبوزات الصباح الطازجة", available: true }
      ]
    },
    {
      id: "st-desserts",
      name: "حلواني وكافيه لافندر",
      category: "desserts",
      cities: ["كفر الشيخ"],
      area: "تقسيم 2 - بجوار الميدان",
      description: "كنافة بالقشطة والمكسرات، بسبوسة بالسمن البلدي، تورت ومشروبات باردة.",
      rating: 4.8,
      reviews: 315,
      eta: "25-35 دقيقة",
      deliveryFee: 18,
      minOrder: 65,
      commission: 12,
      promoText: "حلو يومك بأسرع دليفري",
      isOpen: true,
      image: "./assets/desserts.jpg",
      items: [
        { id: "m-501", name: "صينية كنافة نابلسية بالفستق", price: 190, desc: "كنافة ذهبية مقرمشة مع شربات دافئ وفستق حلبي", available: true },
        { id: "m-502", name: "علبة بسبوسة بالسمن البلدي (كيلو)", price: 165, desc: "بسبوسة مرملة باللوز والبندق", available: true },
        { id: "m-503", name: "آيس كراميل لاتيه لارج", price: 75, desc: "قهوة باردة غنية بكريمة وكراميل صوص", available: true },
        { id: "m-504", name: "ميكس شرقي عائلي", price: 230, desc: "تشكيلة كنافة وبقلاوة وبسبوسة تكفي 5 أفراد", available: true }
      ]
    },
    {
      id: "st-oriental",
      name: "سفرة الخير للأكلات البيتية",
      category: "oriental",
      cities: ["كفر الشيخ", "بلطيم"],
      area: "سخا - طريق الجامعة",
      description: "أكلات مصرية أصلية، حواوشي وطحينة ومخلل وطواجن وعيش بلدي سخن.",
      rating: 4.7,
      reviews: 198,
      eta: "30-40 دقيقة",
      deliveryFee: 15,
      minOrder: 55,
      commission: 10,
      promoText: "خصم 20 ج.م في بلطيم",
      isOpen: true,
      image: "./assets/oriental.jpg",
      items: [
        { id: "m-601", name: "طبق حمص وطحينة بالزيت مع عيش", price: 60, desc: "مقبلات شرقية طازجة مع 3 أرغفة بلدي", available: true },
        { id: "m-602", name: "حواوشي بلدي إسكندراني (2 رغيف)", price: 115, desc: "لحم بلدي متبل مع طحينة ومخلل", available: true },
        { id: "m-603", name: "وجبة غداء بيتي كاملة", price: 160, desc: "مكرونة بشاميل أو أرز مع فراخ بانيه وسلطة", available: true }
      ]
    },
    {
      id: "st-snacks",
      name: "مانجو آند فرايز بلطيم",
      category: "snacks",
      cities: ["بلطيم"],
      area: "مصيف بلطيم - منطقة الفنار",
      description: "عصير مانجو طبيعي فريش وبطاطس كرسبي ومقرمشات سريعة على الكورنيش.",
      rating: 4.8,
      reviews: 164,
      eta: "20-30 دقيقة",
      deliveryFee: 20,
      minOrder: 50,
      commission: 12,
      promoText: "مثالي لأجواء الشاطئ",
      isOpen: true,
      image: "./assets/fries.jpg",
      items: [
        { id: "m-701", name: "عصير مانجو طبيعي فريش (كبير)", price: 55, desc: "مانجو طبيعي 100% بدون سكر مضاف", available: true },
        { id: "m-702", name: "باكيت بطاطس كرسبي بالجبنة", price: 65, desc: "بطاطس ذهبية مقرمشة مع صوص شيدر وهالبينو", available: true },
        { id: "m-703", name: "عرض الشاطئ (2 عصير + 2 بطاطس)", price: 190, desc: "أسرع تسالي توصلك لحد الشاليه أو الشاطئ", available: true }
      ]
    }
  ],
  drivers: [
    { id: "drv-1", name: "كابتن محمود السيد", phone: "01023456789", city: "كفر الشيخ", vehicle: "موتوسيكل", online: true, deliveries: 48, cashCollected: 4250 },
    { id: "drv-2", name: "كابتن أحمد فتحي", phone: "01198765432", city: "بلطيم", vehicle: "موتوسيكل", online: true, deliveries: 37, cashCollected: 3680 },
    { id: "drv-3", name: "كابتن إسلام حسن", phone: "01234567890", city: "كفر الشيخ", vehicle: "سيارة", online: false, deliveries: 21, cashCollected: 2940 },
    { id: "drv-4", name: "كابتن كريم عبد الله", phone: "01511223344", city: "بلطيم", vehicle: "موتوسيكل", online: true, deliveries: 29, cashCollected: 2490 }
  ],
  promos: [
    { id: "pr-1", code: "KF15", type: "percent", value: 15, minOrder: 100, label: "خصم 15% على الطلبات فوق 100 ج.م", active: true },
    { id: "pr-2", code: "BALTIM20", type: "fixed", value: 20, minOrder: 120, label: "خصم 20 ج.م لطلبات كفر الشيخ وبلطيم", active: true },
    { id: "pr-3", code: "FREE50", type: "delivery", value: 100, minOrder: 200, label: "توصيل مجاني للطلبات فوق 200 ج.م", active: true }
  ],
  orders: [
    {
      id: "TK-1042",
      createdAt: "2026-12-26T04:10:00Z",
      storeId: "st-grills",
      storeName: "مشويات أولاد الحاج",
      customerName: "أحمد علي",
      customerPhone: "01066554433",
      city: "كفر الشيخ",
      zoneName: "شارع النبوي المهندس",
      address: "عمارة 14 الدور الثالث شقة 6",
      paymentMethod: "كاش عند الاستلام",
      notes: "طحينة زيادة وعيش سخن من فضلك",
      items: [
        { id: "m-101", name: "نصف كيلو كفتة ضاني مشوية", price: 185, qty: 1 },
        { id: "m-104", name: "ساندوتش كفتة طحينة", price: 55, qty: 2 }
      ],
      subtotal: 295,
      deliveryFee: 15,
      discount: 0,
      promoCode: "",
      total: 310,
      commissionRate: 12,
      status: "on_the_way",
      driverId: "drv-1"
    },
    {
      id: "TK-1043",
      createdAt: "2026-12-26T04:28:00Z",
      storeId: "st-fried",
      storeName: "كرسبي بلطيم بروست",
      customerName: "منى محمد",
      customerPhone: "01288776655",
      city: "بلطيم",
      zoneName: "مصيف بلطيم - الفنار",
      address: "شارع 5 عمارة النيل الدور الأرضي",
      paymentMethod: "فودافون كاش",
      notes: "بدون شطة",
      items: [
        { id: "m-201", name: "بوكس كرسبي 4 قطع", price: 165, qty: 2 }
      ],
      subtotal: 330,
      deliveryFee: 22,
      discount: 20,
      promoCode: "BALTIM20",
      total: 332,
      commissionRate: 12,
      status: "preparing",
      driverId: "drv-2"
    },
    {
      id: "TK-1044",
      createdAt: "2026-12-26T04:42:00Z",
      storeId: "st-shawarma",
      storeName: "شاورما الشام الأصلي",
      customerName: "يوسف سامح",
      customerPhone: "01144332211",
      city: "كفر الشيخ",
      zoneName: "تقسيم 2 وتقسيم 4",
      address: "خلف مسجد التوحيد برج السلام",
      paymentMethod: "إنستاباي (InstaPay)",
      notes: "",
      items: [
        { id: "m-301", name: "ساندوتش شاورما دجاج عربي", price: 75, qty: 3 }
      ],
      subtotal: 225,
      deliveryFee: 18,
      discount: 0,
      promoCode: "",
      total: 243,
      commissionRate: 10,
      status: "new",
      driverId: ""
    },
    {
      id: "TK-1041",
      createdAt: "2026-12-26T03:15:00Z",
      storeId: "st-desserts",
      storeName: "حلواني وكافيه لافندر",
      customerName: "سارة إبراهيم",
      customerPhone: "01099112233",
      city: "كفر الشيخ",
      zoneName: "وسط البلد والاستاد",
      address: "بجوار نادي كفر الشيخ",
      paymentMethod: "كاش عند الاستلام",
      notes: "",
      items: [
        { id: "m-501", name: "صينية كنافة نابلسية بالفستق", price: 190, qty: 1 },
        { id: "m-503", name: "آيس كراميل لاتيه لارج", price: 75, qty: 2 }
      ],
      subtotal: 340,
      deliveryFee: 15,
      discount: 51,
      promoCode: "KF15",
      total: 304,
      commissionRate: 12,
      status: "delivered",
      driverId: "drv-1"
    }
  ]
};
