// KTI SIMS - Kokoben Technical Institute
// School Information Management System
// app.js - Main Application Script

// ==========================================
// DATA AND CONSTANTS
// ==========================================

const DEPTS = [
  'Electrical Engineering Technology',
  'Building Construction Technology',
  'Wood Construction Technology',
  'Fashion Designing Technology',
  'Hospitality & Catering Management'
];

const DS = {
  'Electrical Engineering Technology': 'EET',
  'Building Construction Technology':  'BCT',
  'Wood Construction Technology':      'WCT',
  'Fashion Designing Technology':      'FDT',
  'Hospitality & Catering Management': 'HCM'
};

// GRADING: [minMark, maxMark, grade, remarks, cssClass]
const GRADING = [
  [75, 100, 'A',  'Distinction',  'gA' ],
  [70,  74, 'B+', 'Upper Credit', 'gBp'],
  [65,  69, 'B-', 'Credit',       'gBm'],
  [55,  64, 'C+', 'Credit',       'gCp'],
  [50,  54, 'C-', 'Lower Credit', 'gCm'],
  [45,  49, 'D',  'Pass',         'gD' ],
  [40,  44, 'E',  'Pass',         'gE' ],
  [0,   39, 'F',  'Fail',         'gF' ]
];

// Assessment weights - must total 1.0
const W = { class_test: 0.10, assignment: 0.10, mid_sem: 0.30, end_sem: 0.60 };

const SUBJ_MAP = {
  'Electrical Engineering Technology': ['Mathematics','English Language','Technical Drawing','Electrical Installation','Basic Electronics','Circuit Theory','ICT'],
  'Building Construction Technology':  ['Mathematics','English Language','Technical Drawing','Building Construction','Surveying','Masonry','Plumbing'],
  'Wood Construction Technology':      ['Mathematics','English Language','Technical Drawing','Wood Technology','Joinery','Furniture Making','Finishing'],
  'Fashion Designing Technology':      ['English Language','Fashion & Design','Pattern Making','Textile Science','Garment Construction','Entrepreneurship','Art'],
  'Hospitality & Catering Management': ['English Language','Food & Nutrition','Food Production','Front Office','Housekeeping','Entrepreneurship','ICT']
};

// In-memory database
var DB = { students: [], scores: {}, teachers: [], subjects: [], photos: {} };
var CU = null;   // Current User
var LR = 'admin'; // Login Role

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function grd(sc) {
  return GRADING.find(function(g) { return sc >= g[0] && sc <= g[1]; }) || GRADING[7];
}

function wt(raw, type) {
  return parseFloat((raw * W[type]).toFixed(2));
}

function stuTotal(sid, yr, sem, dept) {
  var subjs = SUBJ_MAP[dept] || [];
  if (!subjs.length) return 0;
  var tots = subjs.map(function(s) {
    var t = 0;
    ['class_test','assignment','mid_sem','end_sem'].forEach(function(at) {
      t += (DB.scores[sid+'|'+yr+'|'+sem+'|'+s+'|'+at] || 0) * W[at];
    });
    return t;
  });
  return tots.reduce(function(a,b){ return a+b; }, 0) / tots.length;
}

// ==========================================
// SEED / DEMO DATA
// ==========================================

function seed() {
  var ns = [
    ['Kwame','Asante'],['Ama','Boateng'],['Kofi','Mensah'],['Akua','Owusu'],
    ['Kweku','Darko'],['Abena','Frimpong'],['Yaw','Agyei'],['Akosua','Tawiah'],
    ['Kojo','Appiah'],['Efua','Amoah'],['Kwabena','Sarkodie'],['Adwoa','Amponsah'],
    ['Kwesi','Poku'],['Afi','Nyarko'],['Kwadwo','Asare'],['Adjoa','Twumasi'],
    ['Yaa','Kyei'],['Fiifi','Agyemang'],['Mabel','Ofori'],['Emmanuel','Bonsu'],
    ['Priscilla','Baffoe'],['Richard','Asamoah'],['Grace','Opoku'],['Isaac','Ntim'],
    ['Patience','Osei']
  ];

  DEPTS.forEach(function(dept, di) {
    for (var i = 0; i < 5; i++) {
      var ni  = (di * 5 + i) % ns.length;
      var yr  = (i % 3) + 1;
      var sm  = (i % 2) + 1;
      var num = String(di * 10 + i + 1);
      while (num.length < 3) num = '0' + num;
      var sid = 'KTI/202' + (4 - di % 3) + '/' + num;
      DB.students.push({
        id: sid,
        firstName: ns[ni][0],
        lastName:  ns[ni][1],
        dept:      dept,
        year:      yr,
        semester:  sm,
        gender:    i % 2 === 0 ? 'Male' : 'Female',
        dob:       '200' + ((i % 8) + 2) + '-0' + ((i % 9) + 1) + '-15',
        phone:     '024' + (Math.floor(Math.random() * 9000000) + 1000000)
      });
      (SUBJ_MAP[dept] || []).forEach(function(subj) {
        ['class_test','assignment','mid_sem','end_sem'].forEach(function(at) {
          DB.scores[sid+'|'+yr+'|'+sm+'|'+subj+'|'+at] = Math.floor(Math.random() * 55) + 40;
        });
      });
    }
  });

  DB.teachers = [
    { id:'T001', name:'Mr. Kofi Acheampong',  email:'k.acheampong@kti.edu.gh', dept:'Electrical Engineering Technology', subjects:['Mathematics','Technical Drawing'],      pin:'1234', role:'Teacher' },
    { id:'T002', name:'Mrs. Ama Kusi',         email:'a.kusi@kti.edu.gh',        dept:'Building Construction Technology',  subjects:['Building Construction','Surveying'],   pin:'5678', role:'HOD'     },
    { id:'T003', name:'Mr. Yaw Darko',         email:'y.darko@kti.edu.gh',       dept:'Fashion Designing Technology',      subjects:['Fashion & Design','Pattern Making'],   pin:'2468', role:'Teacher' },
    { id:'T004', name:'Mrs. Akua Frimpong',    email:'a.frimpong@kti.edu.gh',    dept:'Hospitality & Catering Management', subjects:['Food & Nutrition','Food Production'],  pin:'1357', role:'Teacher' },
    { id:'T005', name:'Mr. Bernard Antwi',     email:'b.antwi@kti.edu.gh',       dept:'Wood Construction Technology',      subjects:['Wood Technology','Joinery'],           pin:'9012', role:'Teacher' }
  ];

  DB.subjects = [];
  var cnt = 100;
  DEPTS.forEach(function(dept) {
    (SUBJ_MAP[dept] || []).forEach(function(s, si) {
      var code = DS[dept] + String(cnt + si);
      var tchr = DB.teachers.find(function(t){ return t.dept === dept; });
      DB.subjects.push({
        code:     code,
        name:     s,
        dept:     dept,
        year:     si < 3 ? 1 : si < 5 ? 2 : 3,
        semester: (si % 2) + 1,
        teacher:  tchr ? tchr.name : 'TBA'
      });
    });
    cnt += 10;
  });
}

// ==========================================
// AUTH - LOGIN / LOGOUT
// ==========================================

var ADMINS = [
  { email:'admin@kti.edu.gh',     pass:'admin123',    name:'Administrator',    role:'admin', adminRole:'Super Admin',    canManageAdmins:true  },
  { email:'principal@kti.edu.gh', pass:'principal1',  name:'Principal Mensah', role:'admin', adminRole:'Principal',      canManageAdmins:false },
  { email:'hod@kti.edu.gh',       pass:'hod2024',     name:'HOD Office',       role:'admin', adminRole:'HOD',            canManageAdmins:false }
];

// Co-admin accounts (managed at runtime)
var CO_ADMINS = [];

function setRole(role) {
  LR = role;

  // Update tab active state
  var tabs = document.querySelectorAll('.rtab');
  tabs.forEach(function(t) { t.classList.remove('active'); });
  var roleMap = { admin: 0, teacher: 1, parent: 2 };
  if (tabs[roleMap[role]]) tabs[roleMap[role]].classList.add('active');

  var form = document.getElementById('lfa');
  var hint = document.getElementById('demo-hint');
  if (!form) return;

  if (role === 'admin') {
    form.innerHTML = '<div class="fg"><label>Email</label><input type="text" id="lemail" value="admin@kti.edu.gh"/></div><div class="fg"><label>Password</label><input type="password" id="lpin" value="admin123"/></div>';
    if (hint) hint.textContent = 'Admin: admin@kti.edu.gh / admin123';
  } else if (role === 'teacher') {
    form.innerHTML = '<div class="fg"><label>Email</label><input type="text" id="lemail" value="k.acheampong@kti.edu.gh"/></div><div class="fg"><label>PIN</label><input type="password" id="lpin" value="1234"/></div>';
    if (hint) hint.textContent = 'Teacher: k.acheampong@kti.edu.gh / 1234';
  } else if (role === 'parent') {
    form.innerHTML = '<div class="fg"><label>Student Number</label><input type="text" id="lemail" placeholder="e.g. KTI/2024/001"/></div>';
    if (hint) hint.textContent = 'Enter your ward\'s student number';
  }
}

function doLogin() {
  var emailEl = document.getElementById('lemail');
  var pinEl   = document.getElementById('lpin');
  if (!emailEl) { toast('Login form error. Refresh and try again.', 'e'); return; }
  var email = emailEl.value.trim();
  var pin   = pinEl ? pinEl.value.trim() : '';
  if (!email) { toast('Please enter your credentials.', 'e'); return; }

  if (LR === 'parent') {
    CU = { name: 'Parent/Guardian', role: 'parent', sid: email };
    launch();
    return;
  }
  if (LR === 'admin') {
    var acc = ADMINS.find(function(a) { return a.email === email && a.pass === pin; });
    if (acc) { CU = acc; launch(); return; }
    var coadm = CO_ADMINS.find(function(a) { return a.email === email && a.pass === pin; });
    if (coadm) { CU = coadm; launch(); return; }
  }
  if (LR === 'teacher') {
    var t = DB.teachers.find(function(t) { return t.email === email && t.pin === pin; });
    if (t) { CU = { name: t.name, role: 'teacher', dept: t.dept, email: t.email }; launch(); return; }
  }
  toast('Invalid credentials. Please try again.', 'e');
}

function launch() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  var un = document.getElementById('uname');
  var ur = document.getElementById('urole');
  var av = document.getElementById('uav');
  var sr = document.getElementById('srole');
  if (un) un.textContent = CU.name;
  if (ur) ur.textContent = CU.role.charAt(0).toUpperCase() + CU.role.slice(1);
  if (av) av.textContent = CU.name.charAt(0).toUpperCase();
  if (sr) sr.textContent = CU.role.charAt(0).toUpperCase() + CU.role.slice(1);
  buildNav();
  nav(CU.role === 'parent' ? 'parent' : 'dashboard');
}

function doLogout() {
  CU = null;
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  setRole('admin');
}

var NAV_CFG = {
  admin: [
    { id:'dashboard', label:'Dashboard',    icon:'D' },
    { id:'students',  label:'Students',     icon:'S' },
    { id:'scores',    label:'Score Entry',  icon:'E' },
    { id:'reports',   label:'Reports',      icon:'R' },
    { id:'teachers',  label:'Teachers',     icon:'T' },
    { id:'subjects',  label:'Subjects',     icon:'J' },
    { id:'analytics', label:'Analytics',    icon:'A' },
    { id:'parent',    label:'Parent Portal',icon:'P' },
    { id:'settings',  label:'Settings',     icon:'G' }
  ],
  teacher: [
    { id:'dashboard', label:'Dashboard',   icon:'D' },
    { id:'scores',    label:'Score Entry', icon:'E' },
    { id:'students',  label:'Students',    icon:'S' },
    { id:'reports',   label:'Reports',     icon:'R' }
  ],
  parent: [
    { id:'parent', label:'View Report', icon:'R' }
  ]
};

function buildNav() {
  var cfg = NAV_CFG[CU.role] || NAV_CFG.parent;
  var nav = document.getElementById('snav');
  if (!nav) return;
  nav.innerHTML = cfg.map(function(item) {
    return '<div class="ni" id="nav-' + item.id + '" onclick="nav(\'' + item.id + '\')">' + item.label + '</div>';
  }).join('');
}

function nav(p) {
  document.querySelectorAll('.page').forEach(function(pg) { pg.classList.remove('active'); });
  document.querySelectorAll('.ni').forEach(function(n) { n.classList.remove('active'); });
  var pageEl = document.getElementById('page-' + p);
  var navEl  = document.getElementById('nav-' + p);
  if (pageEl) pageEl.classList.add('active');
  if (navEl)  navEl.classList.add('active');
  var titles = {
    dashboard:'Dashboard', students:'Student Register', scores:'Score Entry',
    reports:'Reports & PDF', teachers:'Teaching Staff', subjects:'Subject Registry',
    analytics:'Analytics', parent:'Parent Portal', settings:'System Settings'
  };
  var pt = document.getElementById('ptitle');
  if (pt) pt.textContent = titles[p] || p;
  if (p === 'dashboard') renderDash();
  if (p === 'students')  renderStudents();
  if (p === 'scores')    renderScores();
  if (p === 'reports')   renderReportsPage();
  if (p === 'teachers')  renderTeachers();
  if (p === 'subjects')  renderSubjects();
  if (p === 'analytics') renderAnalytics();
  if (p === 'parent')    renderParent();
  if (p === 'settings')  renderSettings();
}

// ==========================================
// DASHBOARD
// ==========================================

var deptChartInst  = null;
var gradeChartInst = null;

function renderDash() {
  var pg = document.getElementById('page-dashboard');
  if (!pg) return;
  var allTotals = DB.students.map(function(s) { return stuTotal(s.id, s.year, s.semester, s.dept); });
  var avg = allTotals.length ? Math.round(allTotals.reduce(function(a,b){return a+b;},0) / allTotals.length) : 0;
  var atRisk = allTotals.filter(function(t){ return t < 40; }).length;

  pg.innerHTML = '<div class="sg">' +
    '<div class="sc"><div class="sl">Total Students</div><div class="sv">' + DB.students.length + '</div><div class="su">All departments</div></div>' +
    '<div class="sc gold"><div class="sl">Teachers</div><div class="sv">' + DB.teachers.length + '</div><div class="su">Teaching staff</div></div>' +
    '<div class="sc blue"><div class="sl">Avg Score</div><div class="sv">' + avg + '%</div><div class="su">All students</div></div>' +
    '<div class="sc red"><div class="sl">At Risk</div><div class="sv">' + atRisk + '</div><div class="su">Below pass mark</div></div>' +
    '</div>' +
    '<div class="cg">' +
    '<div class="card"><div class="ch"><div class="ct">Students per Department</div></div><canvas id="deptBarChart" height="180"></canvas></div>' +
    '<div class="card"><div class="ch"><div class="ct">Grade Distribution</div></div><canvas id="gradeDonutChart" height="180"></canvas></div>' +
    '</div>' +
    '<div class="card"><div class="ch"><div class="ct">Recent Entries</div></div>' +
    '<table class="dt"><thead><tr><th>Student</th><th>Dept</th><th>Subject</th><th>Score</th><th>Grade</th></tr></thead><tbody id="d-recent"></tbody></table>' +
    '</div>';

  // Recent rows
  var rBody = document.getElementById('d-recent');
  if (rBody) {
    rBody.innerHTML = DB.students.slice(0,8).map(function(s) {
      var subj = (SUBJ_MAP[s.dept] || [])[0] || 'Mathematics';
      var key  = s.id+'|'+s.year+'|'+s.semester+'|'+subj+'|class_test';
      var raw  = DB.scores[key] || 0;
      var g    = grd(raw);
      return '<tr><td><strong>' + s.firstName + ' ' + s.lastName + '</strong></td><td>' + DS[s.dept] + '</td><td>' + subj + '</td><td>' + raw + '</td><td><span class="gb ' + g[4] + '">' + g[2] + '</span></td></tr>';
    }).join('');
  }

  // Charts
  if (typeof Chart !== 'undefined') {
    if (deptChartInst)  { deptChartInst.destroy();  deptChartInst  = null; }
    if (gradeChartInst) { gradeChartInst.destroy(); gradeChartInst = null; }

    var dc = document.getElementById('deptBarChart');
    if (dc) {
      deptChartInst = new Chart(dc, {
        type: 'bar',
        data: {
          labels: DEPTS.map(function(d){ return DS[d]; }),
          datasets: [{ label:'Students', data: DEPTS.map(function(d){ return DB.students.filter(function(s){ return s.dept===d; }).length; }), backgroundColor:'#1a5c2e', borderRadius:6 }]
        },
        options: { responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true } } }
      });
    }

    var gc = document.getElementById('gradeDonutChart');
    if (gc) {
      gradeChartInst = new Chart(gc, {
        type: 'doughnut',
        data: {
          labels: ['Distinction','Credit','Pass','Fail'],
          datasets: [{ data: [
            allTotals.filter(function(t){return t>=75;}).length,
            allTotals.filter(function(t){return t>=65&&t<75;}).length,
            allTotals.filter(function(t){return t>=40&&t<65;}).length,
            allTotals.filter(function(t){return t<40;}).length
          ], backgroundColor:['#2e7d32','#1565c0','#f57f17','#c62828'], borderWidth:2 }]
        },
        options: { responsive:true, plugins:{ legend:{ position:'bottom' } } }
      });
    }
  }
}

// ==========================================
// STUDENTS
// ==========================================

var sfilt='', dfilt='', yrfilt='';

function renderStudents() {
  var pg = document.getElementById('page-students');
  if (!pg) return;
  pg.innerHTML = '<div class="fb" style="margin-bottom:16px">' +
    '<div class="fg-row">' +
    '<input type="text" placeholder="Search students..." id="stu-search" style="padding:8px 13px;border:1.5px solid var(--border);border-radius:7px;font-size:13px;width:220px;outline:none" oninput="filterStu(this.value)"/>' +
    '<select style="padding:8px 12px;border:1.5px solid var(--border);border-radius:6px;font-size:13px;outline:none" onchange="filterDept(this.value)">' +
    '<option value="">All Departments</option>' + DEPTS.map(function(d){ return '<option value="'+d+'">'+d+'</option>'; }).join('') + '</select>' +
    '</div>' +
    '<div class="fg-row">' +'<button class="btn bg" onclick="showAddStudentForm()">+ Add Student</button>' +'<button class="btn bout" onclick="showCSVImport()">&#128194; Import CSV</button>' +'<button class="btn bout" onclick="showPhotoUpload()">&#128247; Upload Photos</button>' +'</div>' +
    '</div>' +
    '<div class="card"><div class="ch"><div class="ct">Student Register</div><div class="csub" id="stu-count"></div></div>' +
    '<div style="overflow-x:auto"><table class="dt"><thead><tr><th>Photo</th><th>Student No.</th><th>Full Name</th><th>Department</th><th>Year</th><th>Sem</th><th>Gender</th><th>Actions</th></tr></thead><tbody id="stu-tbody"></tbody></table></div></div>' +
    '<div id="add-student-form" style="display:none"><div class="card"><div class="ch"><div class="ct">Add New Student</div></div>' +
    '<div class="f2">' +
    '<div class="fg2 fspan"><label>Student Number</label><input id="ns-id" placeholder="e.g. KTI/2025/026"/></div>' +
    '<div class="fg2"><label>First Name</label><input id="ns-fn"/></div>' +
    '<div class="fg2"><label>Last Name</label><input id="ns-ln"/></div>' +
    '<div class="fg2 fspan"><label>Department</label><select id="ns-dept">' + DEPTS.map(function(d){ return '<option>'+d+'</option>'; }).join('') + '</select></div>' +
    '<div class="fg2"><label>Year</label><select id="ns-yr"><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option></select></div>' +
    '<div class="fg2"><label>Semester</label><select id="ns-sem"><option value="1">Semester 1</option><option value="2">Semester 2</option></select></div>' +
    '<div class="fg2"><label>Gender</label><select id="ns-gen"><option>Male</option><option>Female</option></select></div>' +
    '<div class="fg2"><label>Date of Birth</label><input type="date" id="ns-dob"/></div>' +
    '<div class="fg2 fspan"><label>Phone</label><input id="ns-phone" placeholder="0244000000"/></div>' +
    '</div>' +
    '<div style="margin-top:14px;display:flex;gap:10px">' +
    '<button class="btn bg" onclick="addStudent()">Save Student</button>' +
    '<button class="btn bout" onclick="document.getElementById(\'add-student-form\').style.display=\'none\'">Cancel</button>' +
    '</div></div></div>';
  renderStudentTable();
}

function renderStudentTable() {
  var list = DB.students;
  if (sfilt)  list = list.filter(function(s){ return (s.firstName+' '+s.lastName+' '+s.id).toLowerCase().indexOf(sfilt.toLowerCase()) !== -1; });
  if (dfilt)  list = list.filter(function(s){ return s.dept === dfilt; });
  if (yrfilt) list = list.filter(function(s){ return String(s.year) === yrfilt; });
  var cnt = document.getElementById('stu-count');
  if (cnt) cnt.textContent = list.length + ' students';
  var tb = document.getElementById('stu-tbody');
  if (!tb) return;
  if (!list.length) { tb.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">No students found</td></tr>'; return; }
  tb.innerHTML = list.map(function(s) {
    var photo = DB.photos[s.id];
    var photoHTML = photo
      ? '<img src="'+photo+'" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--border)"/>'
      : '<div style="width:36px;height:36px;border-radius:50%;background:var(--border);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:var(--muted)">'+s.firstName.charAt(0)+'</div>';
    return '<tr><td>'+photoHTML+'</td><td><span class="fm" style="color:var(--g);font-weight:600;font-size:12px">'+s.id+'</span></td>' +
      '<td><strong>'+s.firstName+' '+s.lastName+'</strong></td>' +
      '<td style="font-size:12px">'+s.dept+'</td>' +
      '<td>Year '+s.year+'</td><td>Sem '+s.semester+'</td>' +
      '<td>'+s.gender+'</td>' +
      '<td><button class="btn bout bsm" onclick="quickReport(\''+s.id+'\')">Report</button>' +
      ' <button class="btn bout bsm" onclick="uploadPhotoFor(\''+s.id+'\')">Photo</button>' +
      ' <button class="btn bout bsm" onclick="deleteStudent(\''+s.id+'\')" style="color:var(--red)">Delete</button></td></tr>';
  }).join('');
}

function filterStu(v)  { sfilt  = v; renderStudentTable(); }
function filterDept(v) { dfilt  = v; renderStudentTable(); }
function filterYear(v) { yrfilt = v; renderStudentTable(); }

function showAddStudentForm() {
  var f = document.getElementById('add-student-form');
  if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
}

function addStudent() {
  var id = document.getElementById('ns-id') ? document.getElementById('ns-id').value.trim() : '';
  var fn = document.getElementById('ns-fn') ? document.getElementById('ns-fn').value.trim() : '';
  var ln = document.getElementById('ns-ln') ? document.getElementById('ns-ln').value.trim() : '';
  if (!id || !fn || !ln) { toast('Please fill all required fields.', 'e'); return; }
  if (DB.students.find(function(s){ return s.id === id; })) { toast('Student number already exists!', 'e'); return; }
  DB.students.push({
    id: id, firstName: fn, lastName: ln,
    dept:     document.getElementById('ns-dept').value,
    year:     parseInt(document.getElementById('ns-yr').value),
    semester: parseInt(document.getElementById('ns-sem').value),
    gender:   document.getElementById('ns-gen').value,
    dob:      document.getElementById('ns-dob').value,
    phone:    document.getElementById('ns-phone').value
  });
  document.getElementById('add-student-form').style.display = 'none';
  renderStudentTable();
  toast('Student ' + fn + ' ' + ln + ' added.', 's');
}

function deleteStudent(id) {
  if (!confirm('Delete this student?')) return;
  DB.students = DB.students.filter(function(s){ return s.id !== id; });
  renderStudentTable();
  toast('Student removed.', 's');
}

function quickReport(sid) {
  nav('reports');
  setTimeout(function() {
    var el = document.getElementById('rpt-id');
    if (el) { el.value = sid; lookupRptStu(sid); previewReport(); }
  }, 200);
}

// ==========================================
// SCORE ENTRY
// ==========================================

function renderScores() {
  var pg = document.getElementById('page-scores');
  if (!pg) return;
  var deptOpts = DEPTS.map(function(d){ return '<option value="'+d+'">'+d+'</option>'; }).join('');
  pg.innerHTML = '<div class="card" style="margin-bottom:16px">' +
    '<div class="ch"><div class="ct">Score Entry Portal</div><button class="btn bg bsm" onclick="toast(\'Scores saved.\',\'s\')">Save All</button></div>' +
    '<div class="f3" style="margin-bottom:12px">' +
    '<div class="fg2"><label>Academic Year</label><select id="se-acyr"><option>2024/2025</option><option>2023/2024</option></select></div>' +
    '<div class="fg2"><label>Year of Study</label><select id="se-yr" onchange="refreshScoreTable()"><option value="1">Year 1</option><option value="2" selected>Year 2</option><option value="3">Year 3</option></select></div>' +
    '<div class="fg2"><label>Semester</label><select id="se-sem" onchange="refreshScoreTable()"><option value="1" selected>Semester 1</option><option value="2">Semester 2</option></select></div>' +
    '</div>' +
    '<div class="f3">' +
    '<div class="fg2"><label>Department</label><select id="se-dept" onchange="populateSubjects();refreshScoreTable()">' + deptOpts + '</select></div>' +
    '<div class="fg2"><label>Subject</label><select id="se-subj" onchange="refreshScoreTable()"></select></div>' +
    '<div class="fg2"><label>Assessment</label><select id="se-atype" onchange="refreshScoreTable()">' +
    '<option value="class_test">Class Test (10%)</option>' +
    '<option value="assignment">Assignment (10%)</option>' +
    '<option value="mid_sem">Mid-Semester (30%)</option>' +
    '<option value="end_sem">End of Semester (60%)</option>' +
    '</select></div>' +
    '</div>' +
    '</div>' +
    '<div class="card"><div class="ch"><div class="ct" id="se-title">Students</div><div class="csub" id="se-sub"></div></div>' +
    '<div style="overflow-x:auto"><table class="stbl"><thead><tr>' +
    '<th style="text-align:left;width:130px">Student No.</th>' +
    '<th style="text-align:left">Name</th>' +
    '<th>Score (/100)</th><th>Weighted</th><th>Grade</th><th>Remarks</th>' +
    '</tr></thead><tbody id="se-tbody"></tbody></table></div>' +
    '<div style="margin-top:12px;text-align:right"><button class="btn bg" onclick="toast(\'Scores saved.\',\'s\')">Save Scores</button></div></div>';
  populateSubjects();
  refreshScoreTable();
}

function populateSubjects() {
  var dept = document.getElementById('se-dept');
  var sel  = document.getElementById('se-subj');
  if (!sel || !dept) return;
  var subjs = SUBJ_MAP[dept.value] || [];
  sel.innerHTML = subjs.map(function(s){ return '<option value="'+s+'">'+s+'</option>'; }).join('');
}

function refreshScoreTable() {
  var deptEl  = document.getElementById('se-dept');
  var yrEl    = document.getElementById('se-yr');
  var semEl   = document.getElementById('se-sem');
  var subjEl  = document.getElementById('se-subj');
  var atEl    = document.getElementById('se-atype');
  if (!deptEl || !yrEl || !semEl || !subjEl || !atEl) return;
  var dept = deptEl.value, yr = yrEl.value, sem = semEl.value, subj = subjEl.value, at = atEl.value;
  var labels = { class_test:'Class Test (10%)', assignment:'Assignment (10%)', mid_sem:'Mid-Semester (30%)', end_sem:'End of Semester (60%)' };
  var titleEl = document.getElementById('se-title'), subEl = document.getElementById('se-sub');
  if (titleEl) titleEl.textContent = 'Students - ' + dept;
  if (subEl)   subEl.textContent   = labels[at] + ' | Sem ' + sem + ' - Year ' + yr;
  var students = DB.students.filter(function(s){ return s.dept === dept; });
  var tbody = document.getElementById('se-tbody');
  if (!tbody) return;
  if (!students.length) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--muted)">No students in this department</td></tr>'; return; }
  tbody.innerHTML = students.map(function(s) {
    var key      = s.id+'|'+yr+'|'+sem+'|'+subj+'|'+at;
    var raw      = DB.scores[key] !== undefined ? DB.scores[key] : '';
    var weighted = raw !== '' ? wt(parseFloat(raw), at) : '';
    var g        = raw !== '' ? grd(parseFloat(raw)) : null;
    return '<tr id="sr-'+s.id+'">' +
      '<td><span class="fm" style="font-size:11.5px;color:var(--g)">'+s.id+'</span></td>' +
      '<td><strong>'+s.firstName+' '+s.lastName+'</strong></td>' +
      '<td><input class="si" type="number" min="0" max="100" value="'+raw+'" id="sc-'+s.id+'" oninput="updateScoreRow(\''+s.id+'\',\''+at+'\',\''+key+'\')"/></td>' +
      '<td class="fm" style="font-weight:700" id="wt-'+s.id+'">'+(weighted !== '' ? parseFloat(weighted).toFixed(1) : '-')+'</td>' +
      '<td id="gr-'+s.id+'">'+(g ? '<span class="gb '+g[4]+'">'+g[2]+'</span>' : '-')+'</td>' +
      '<td class="muted txt-sm" id="rm-'+s.id+'">'+(g ? g[3] : '-')+'</td>' +
      '</tr>';
  }).join('');
}

function updateScoreRow(sid, at, key) {
  var inp = document.getElementById('sc-'+sid);
  if (!inp) return;
  var raw = parseFloat(inp.value);
  if (isNaN(raw)) {
    document.getElementById('wt-'+sid).textContent = '-';
    document.getElementById('gr-'+sid).innerHTML   = '-';
    document.getElementById('rm-'+sid).textContent = '-';
    delete DB.scores[key];
    return;
  }
  raw = Math.min(100, Math.max(0, raw));
  DB.scores[key] = raw;
  var g = grd(raw);
  document.getElementById('wt-'+sid).textContent = wt(raw, at).toFixed(1);
  document.getElementById('gr-'+sid).innerHTML   = '<span class="gb '+g[4]+'">'+g[2]+'</span>';
  document.getElementById('rm-'+sid).textContent = g[3];
}

// ==========================================
// REPORTS PAGE
// ==========================================

function renderReportsPage() {
  var pg = document.getElementById('page-reports');
  if (!pg) return;
  pg.innerHTML = '<div class="card" style="max-width:700px">' +
    '<div class="ct" style="margin-bottom:16px">Generate Report Card or Transcript</div>' +
    '<div class="f2">' +
    '<div class="fg2"><label>Student Number</label><input id="rpt-id" placeholder="e.g. KTI/2024/001" oninput="lookupRptStu(this.value)"/></div>' +
    '<div class="fg2"><label>Student Name (auto)</label><input id="rpt-name" readonly/></div>' +
    '<div class="fg2 fspan"><label>Department (auto)</label><input id="rpt-dept" readonly/></div>' +
    '<div class="fg2"><label>Year of Study</label><select id="rpt-yr"><option value="1">Year 1</option><option value="2" selected>Year 2</option><option value="3">Year 3</option></select></div>' +
    '<div class="fg2"><label>Semester</label><select id="rpt-sem"><option value="1" selected>Semester 1</option><option value="2">Semester 2</option></select></div>' +
    '<div class="fg2"><label>Class Teacher Remarks</label><textarea id="rpt-tremark" rows="2" style="resize:vertical">A diligent student who consistently performs at a high level.</textarea></div>' +
    '<div class="fg2"><label>Principals Remarks</label><textarea id="rpt-premark" rows="2" style="resize:vertical">Keep up the excellent work.</textarea></div>' +
    '</div>' +
    '<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">' +
    '<button class="btn bg" onclick="previewReport()">Preview Report Card</button>' +
    '<button class="btn bgold" onclick="previewTranscript()">Preview Transcript</button>' +
    '<button class="btn bout" onclick="downloadPDF()">Download PDF</button>' +
    '</div></div>' +
    '<div id="report-preview" style="margin-top:20px"></div>';
}

function lookupRptStu(v) {
  var s = DB.students.find(function(s){ return s.id.toLowerCase() === v.toLowerCase(); });
  var ne = document.getElementById('rpt-name'), de = document.getElementById('rpt-dept');
  if (ne) ne.value = s ? s.firstName+' '+s.lastName : '';
  if (de) de.value = s ? s.dept : '';
}

function previewReport() {
  var sidEl = document.getElementById('rpt-id');
  var sid   = sidEl ? sidEl.value.trim() : '';
  var stu   = DB.students.find(function(s){ return s.id.toLowerCase() === sid.toLowerCase(); });
  var rp    = document.getElementById('report-preview');
  if (!stu) { toast('Student not found.', 'e'); return; }
  var yrEl  = document.getElementById('rpt-yr'),  semEl = document.getElementById('rpt-sem');
  var trEl  = document.getElementById('rpt-tremark'), prEl = document.getElementById('rpt-premark');
  var yr    = yrEl  ? parseInt(yrEl.value)  : stu.year;
  var sem   = semEl ? parseInt(semEl.value) : stu.semester;
  var tr    = trEl  ? trEl.value  : '';
  var pr    = prEl  ? prEl.value  : '';
  var subjs = SUBJ_MAP[stu.dept] || [];
  var totals = [];
  var rows = subjs.map(function(subj) {
    var ct = DB.scores[stu.id+'|'+yr+'|'+sem+'|'+subj+'|class_test']  || 0;
    var as = DB.scores[stu.id+'|'+yr+'|'+sem+'|'+subj+'|assignment']  || 0;
    var ms = DB.scores[stu.id+'|'+yr+'|'+sem+'|'+subj+'|mid_sem']     || 0;
    var es = DB.scores[stu.id+'|'+yr+'|'+sem+'|'+subj+'|end_sem']     || 0;
    var tot = Math.round(wt(ct,'class_test') + wt(as,'assignment') + wt(ms,'mid_sem') + wt(es,'end_sem'));
    totals.push(tot);
    var g = grd(tot);
    return '<tr><td><strong>'+subj+'</strong></td><td style="text-align:center">'+ct+'</td><td style="text-align:center">'+as+'</td><td style="text-align:center">'+ms+'</td><td style="text-align:center">'+es+'</td><td style="text-align:center;font-weight:700">'+tot+'</td><td style="text-align:center"><span class="gb '+g[4]+'">'+g[2]+'</span></td><td style="font-size:11px">'+g[3]+'</td></tr>';
  }).join('');
  var overall = totals.length ? Math.round(totals.reduce(function(a,b){return a+b;},0)/totals.length) : 0;
  var og      = grd(overall);
  var passed  = totals.filter(function(t){ return t >= 40; }).length;
  var promo   = passed >= totals.length * 0.6 ? 'PROMOTED' : 'REPEAT';
  if (!rp) return;
  rp.innerHTML = '<div class="rprev" id="printable-report">' +
    '<div class="rph"><div class="rcrest">KTI</div><div style="flex:1"><div class="rsn">Kokoben Technical Institute</div><div style="font-size:11px;color:var(--muted)">P.O. Box KS 1234, Kokoben - Kumasi | Tel: 0322-123456</div><div class="rst">Student Report Card</div></div></div>' +
    '<div class="rsi"><div class="rfield"><label>Student No.</label><div class="rv">'+stu.id+'</div></div><div class="rfield"><label>Full Name</label><div class="rv">'+stu.firstName+' '+stu.lastName+'</div></div><div class="rfield"><label>Department</label><div class="rv">'+stu.dept+'</div></div><div class="rfield"><label>Year</label><div class="rv">Year '+yr+'</div></div><div class="rfield"><label>Semester</label><div class="rv">Semester '+sem+'</div></div><div class="rfield"><label>Academic Year</label><div class="rv">2024/2025</div></div></div>' +
    '<table class="rs"><thead><tr><th style="text-align:left">Subject</th><th>C.Test(10%)</th><th>Assign(10%)</th><th>Mid-Sem(30%)</th><th>End-Sem(60%)</th><th>Total</th><th>Grade</th><th>Remarks</th></tr></thead><tbody>'+rows+'</tbody>' +
    '<tfoot><tr style="background:var(--g);color:white"><td colspan="5"><strong>OVERALL AVERAGE</strong></td><td style="text-align:center;font-weight:800">'+overall+'</td><td style="text-align:center;font-weight:700">'+og[2]+'</td><td>'+og[3]+'</td></tr></tfoot></table>' +
    '<div style="display:flex;gap:12px;margin:14px 0">' +
    '<div style="flex:1;background:'+(promo==='PROMOTED'?'#e8f5e9':'#ffebee')+';border-radius:7px;padding:12px;text-align:center"><div style="font-size:10px;color:var(--muted)">PROMOTION STATUS</div><div style="font-size:17px;font-weight:800;color:'+(promo==='PROMOTED'?'#2e7d32':'#c62828')+'">'+promo+'</div></div>' +
    '<div style="flex:1;background:#e3f2fd;border-radius:7px;padding:12px;text-align:center"><div style="font-size:10px;color:var(--muted)">SUBJECTS PASSED</div><div style="font-size:17px;font-weight:800;color:#1565c0">'+passed+'/'+totals.length+'</div></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
    '<div style="border:1px solid var(--border);border-radius:7px;padding:12px"><div style="font-size:10px;text-transform:uppercase;color:var(--muted);font-weight:700;margin-bottom:6px">Class Teacher Remarks</div><p style="font-size:12.5px;line-height:1.5">'+tr+'</p><div style="border-top:1px solid #ccc;margin-top:16px;padding-top:3px;font-size:10px;color:var(--muted);text-align:center">Signature & Date</div></div>' +
    '<div style="border:1px solid var(--border);border-radius:7px;padding:12px"><div style="font-size:10px;text-transform:uppercase;color:var(--muted);font-weight:700;margin-bottom:6px">Principals Remarks</div><p style="font-size:12.5px;line-height:1.5">'+pr+'</p><div style="border-top:1px solid #ccc;margin-top:16px;padding-top:3px;font-size:10px;color:var(--muted);text-align:center">Signature & Official Stamp</div></div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:14px;font-size:10.5px;color:var(--muted);border-top:1px dashed var(--border);padding-top:10px">Kokoben Technical Institute Academic Records Office | ' + new Date().toLocaleDateString() + '</div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:14px"><button class="btn bgold" onclick="downloadPDF()">Download PDF</button></div>';
  toast('Report generated for ' + stu.firstName + ' ' + stu.lastName, 's');
}

function previewTranscript() {
  var sidEl = document.getElementById('rpt-id');
  var sid   = sidEl ? sidEl.value.trim() : '';
  var stu   = DB.students.find(function(s){ return s.id.toLowerCase() === sid.toLowerCase(); });
  var rp    = document.getElementById('report-preview');
  if (!stu) { toast('Student not found.', 'e'); return; }
  var subjs = SUBJ_MAP[stu.dept] || [];
  var allTotals = [];
  var semRows = [[1,1],[1,2],[2,1],[2,2],[3,1],[3,2]].map(function(pair) {
    var yr = pair[0], sm = pair[1];
    var rows = subjs.map(function(subj) {
      var tot = 0;
      ['class_test','assignment','mid_sem','end_sem'].forEach(function(at) {
        tot += (DB.scores[stu.id+'|'+yr+'|'+sm+'|'+subj+'|'+at] || 0) * W[at];
      });
      tot = Math.round(tot);
      var g = grd(tot);
      return { subj:subj, tot:tot, g:g };
    });
    var semAvg = rows.length ? Math.round(rows.reduce(function(a,b){return a+b.tot;},0)/rows.length) : 0;
    var sg = grd(semAvg);
    allTotals.push(semAvg);
    return '<div style="margin-bottom:16px">' +
      '<div style="background:var(--dark);color:white;padding:7px 12px;border-radius:6px 6px 0 0;font-weight:600;font-size:12.5px">Year '+yr+' - Semester '+sm+'</div>' +
      '<table class="rs" style="margin:0"><thead><tr><th style="text-align:left">Subject</th><th>Score</th><th>Grade</th><th>Remarks</th></tr></thead><tbody>' +
      rows.map(function(r){ return '<tr><td>'+r.subj+'</td><td style="text-align:center;font-weight:700">'+r.tot+'</td><td style="text-align:center"><span class="gb '+r.g[4]+'">'+r.g[2]+'</span></td><td style="font-size:11px">'+r.g[3]+'</td></tr>'; }).join('') +
      '<tr style="background:#f0f9f3"><td><strong>Semester Average</strong></td><td style="text-align:center;font-weight:700">'+semAvg+'</td><td style="text-align:center"><span class="gb '+sg[4]+'">'+sg[2]+'</span></td><td>'+sg[3]+'</td></tr>' +
      '</tbody></table></div>';
  }).join('');
  var cum = allTotals.length ? Math.round(allTotals.reduce(function(a,b){return a+b;},0)/allTotals.length) : 0;
  var cg  = grd(cum);
  if (!rp) return;
  rp.innerHTML = '<div class="rprev" id="printable-report">' +
    '<div class="rph"><div class="rcrest">KTI</div><div><div class="rsn">Kokoben Technical Institute</div><div style="font-size:11px;color:var(--muted)">Official Academic Transcript</div><div class="rst">Transcript - '+stu.firstName+' '+stu.lastName+'</div></div></div>' +
    '<div class="rsi"><div class="rfield"><label>Student No.</label><div class="rv">'+stu.id+'</div></div><div class="rfield"><label>Name</label><div class="rv">'+stu.firstName+' '+stu.lastName+'</div></div><div class="rfield"><label>Department</label><div class="rv">'+stu.dept+'</div></div></div>' +
    semRows +
    '<div style="background:var(--dark);color:white;padding:14px;border-radius:8px;display:flex;align-items:center;justify-content:space-between;margin-top:8px">' +
    '<strong>CUMULATIVE AVERAGE</strong>' +
    '<div style="display:flex;align-items:center;gap:12px"><span style="font-size:20px;font-weight:800">'+cum+'%</span><span class="gb '+cg[4]+'">'+cg[2]+'</span><span style="font-size:12px;color:rgba(255,255,255,.7)">'+cg[3]+'</span></div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:12px;font-size:10.5px;color:var(--muted);border-top:1px dashed var(--border);padding-top:10px">Official Transcript - Kokoben Technical Institute | '+new Date().toLocaleDateString()+'</div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:14px"><button class="btn bgold" onclick="downloadPDF()">Download PDF</button></div>';
  toast('Transcript generated for ' + stu.firstName + ' ' + stu.lastName, 's');
}

function downloadPDF() {
  var el = document.getElementById('printable-report');
  if (!el) { toast('Generate a report first.', 'e'); return; }
  if (typeof html2pdf === 'undefined') { toast('PDF library not loaded. Check internet connection.', 'e'); return; }
  var sidEl = document.getElementById('rpt-id');
  var sid   = sidEl ? sidEl.value.trim() : '';
  var stu   = DB.students.find(function(s){ return s.id === sid; });
  var fname = stu ? stu.firstName + '_' + stu.lastName : 'Student';
  html2pdf().set({
    margin:      [8,8,8,8],
    filename:    'KTI_Report_' + fname + '.pdf',
    image:       { type:'jpeg', quality:0.98 },
    html2canvas: { scale:2, useCORS:true },
    jsPDF:       { unit:'mm', format:'a4', orientation:'portrait' }
  }).from(el).save();
  toast('PDF downloaded!', 's');
}

// ==========================================
// TEACHERS
// ==========================================

function renderTeachers() {
  var pg = document.getElementById('page-teachers');
  if (!pg) return;
  pg.innerHTML = '<div class="fb" style="margin-bottom:16px">' +
    '<input type="text" placeholder="Search teachers..." style="padding:8px 13px;border:1.5px solid var(--border);border-radius:7px;font-size:13px;width:240px;outline:none" oninput="filterTeachers(this.value)"/>' +
    '<button class="btn bg" onclick="showAddTeacherForm()">+ Add Teacher</button></div>' +
    '<div class="card"><div class="ch"><div class="ct">Teaching Staff</div><div class="csub">' + DB.teachers.length + ' staff members</div></div>' +
    '<table class="dt"><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Department</th><th>Subjects</th><th>Role</th><th>Actions</th></tr></thead>' +
    '<tbody id="tchr-tbody"></tbody></table></div>' +
    '<div id="add-teacher-form" style="display:none"><div class="card">' +
    '<div class="ch"><div class="ct">Add New Teacher</div></div>' +
    '<div class="f2">' +
    '<div class="fg2"><label>First Name</label><input id="nt-fn"/></div>' +
    '<div class="fg2"><label>Last Name</label><input id="nt-ln"/></div>' +
    '<div class="fg2 fspan"><label>Email</label><input id="nt-email" type="email" placeholder="teacher@kti.edu.gh"/></div>' +
    '<div class="fg2 fspan"><label>Department</label><select id="nt-dept">' + DEPTS.map(function(d){ return '<option>'+d+'</option>'; }).join('') + '</select></div>' +
    '<div class="fg2"><label>PIN (4 digits)</label><input id="nt-pin" type="password" maxlength="4"/></div>' +
    '<div class="fg2"><label>Role</label><select id="nt-role"><option>Teacher</option><option>HOD</option><option>Principal</option></select></div>' +
    '</div>' +
    '<div style="margin-top:14px;display:flex;gap:10px">' +
    '<button class="btn bg" onclick="addTeacher()">Save Teacher</button>' +
    '<button class="btn bout" onclick="document.getElementById(\'add-teacher-form\').style.display=\'none\'">Cancel</button>' +
    '</div></div></div>';
  renderTeacherTable();
}

function renderTeacherTable(flt) {
  var list = DB.teachers;
  if (flt) list = list.filter(function(t){ return t.name.toLowerCase().indexOf(flt.toLowerCase()) !== -1; });
  var tb = document.getElementById('tchr-tbody');
  if (!tb) return;
  tb.innerHTML = list.map(function(t) {
    return '<tr><td class="fm muted">' + t.id + '</td><td><strong>' + t.name + '</strong></td><td>' + t.email + '</td><td style="font-size:12px">' + t.dept + '</td><td style="font-size:12px">' + t.subjects.join(', ') + '</td><td>' + t.role + '</td>' +
      '<td><button class="btn bout bsm" style="color:var(--red)" onclick="removeTeacher(\'' + t.id + '\')">Remove</button></td></tr>';
  }).join('');
}

function filterTeachers(v) { renderTeacherTable(v); }
function showAddTeacherForm() { var f=document.getElementById('add-teacher-form'); if(f) f.style.display = f.style.display==='none'?'block':'none'; }

function addTeacher() {
  var fn = document.getElementById('nt-fn') ? document.getElementById('nt-fn').value.trim() : '';
  var ln = document.getElementById('nt-ln') ? document.getElementById('nt-ln').value.trim() : '';
  var em = document.getElementById('nt-email') ? document.getElementById('nt-email').value.trim() : '';
  var pn = document.getElementById('nt-pin') ? document.getElementById('nt-pin').value.trim() : '';
  if (!fn||!ln||!em||!pn) { toast('Please fill all fields.', 'e'); return; }
  var id = 'T' + String(DB.teachers.length+1).padStart(3,'0');
  DB.teachers.push({ id:id, name:fn+' '+ln, email:em, dept:document.getElementById('nt-dept').value, subjects:[], pin:pn, role:document.getElementById('nt-role').value });
  document.getElementById('add-teacher-form').style.display='none';
  renderTeacherTable();
  toast(fn+' '+ln+' added.', 's');
}

function removeTeacher(id) {
  if (!confirm('Remove this teacher?')) return;
  DB.teachers = DB.teachers.filter(function(t){ return t.id!==id; });
  renderTeacherTable();
  toast('Teacher removed.', 's');
}

// ==========================================
// SUBJECTS
// ==========================================

function renderSubjects() {
  var pg = document.getElementById('page-subjects');
  if (!pg) return;
  pg.innerHTML = '<div class="fb" style="margin-bottom:16px">' +
    '<input type="text" placeholder="Search subjects..." style="padding:8px 13px;border:1.5px solid var(--border);border-radius:7px;font-size:13px;width:220px;outline:none" oninput="filterSubjectsView(this.value)"/>' +
    '<button class="btn bg" onclick="showAddSubjectForm()">+ Add Subject</button></div>' +
    '<div class="card"><div class="ch"><div class="ct">Subject Registry</div><div class="csub">' + DB.subjects.length + ' subjects</div></div>' +
    '<table class="dt"><thead><tr><th>Code</th><th>Subject</th><th>Department</th><th>Year</th><th>Sem</th><th>Teacher</th><th>Actions</th></tr></thead>' +
    '<tbody id="subj-tbody"></tbody></table></div>' +
    '<div id="add-subject-form" style="display:none"><div class="card">' +
    '<div class="ch"><div class="ct">Add New Subject</div></div>' +
    '<div class="f2">' +
    '<div class="fg2"><label>Subject Code</label><input id="nsubj-code" placeholder="e.g. EET101"/></div>' +
    '<div class="fg2"><label>Subject Name</label><input id="nsubj-name" placeholder="e.g. Mathematics"/></div>' +
    '<div class="fg2 fspan"><label>Department</label><select id="nsubj-dept">' + DEPTS.map(function(d){ return '<option>'+d+'</option>'; }).join('') + '</select></div>' +
    '<div class="fg2"><label>Year</label><select id="nsubj-yr"><option value="1">Year 1</option><option value="2">Year 2</option><option value="3">Year 3</option></select></div>' +
    '<div class="fg2"><label>Semester</label><select id="nsubj-sem"><option value="1">Semester 1</option><option value="2">Semester 2</option></select></div>' +
    '<div class="fg2 fspan"><label>Assign Teacher</label><select id="nsubj-tchr">' + DB.teachers.map(function(t){ return '<option>'+t.name+'</option>'; }).join('') + '</select></div>' +
    '</div>' +
    '<div style="margin-top:14px;display:flex;gap:10px">' +
    '<button class="btn bg" onclick="addSubject()">Save Subject</button>' +
    '<button class="btn bout" onclick="document.getElementById(\'add-subject-form\').style.display=\'none\'">Cancel</button>' +
    '</div></div></div>';
  renderSubjectTable();
}

function renderSubjectTable(flt) {
  var list = DB.subjects;
  if (flt) list = list.filter(function(s){ return s.name.toLowerCase().indexOf(flt.toLowerCase())!==-1 || s.code.toLowerCase().indexOf(flt.toLowerCase())!==-1; });
  var tb = document.getElementById('subj-tbody');
  if (!tb) return;
  tb.innerHTML = list.map(function(s) {
    return '<tr><td class="fm" style="color:var(--g);font-size:12px">'+s.code+'</td><td><strong>'+s.name+'</strong></td><td style="font-size:12px">'+s.dept+'</td><td>Year '+s.year+'</td><td>Sem '+s.semester+'</td><td>'+s.teacher+'</td>' +
      '<td><button class="btn bout bsm" style="color:var(--red)" onclick="removeSubject(\''+s.code+'\')">Remove</button></td></tr>';
  }).join('');
}

function filterSubjectsView(v) { renderSubjectTable(v); }
function showAddSubjectForm() { var f=document.getElementById('add-subject-form'); if(f) f.style.display = f.style.display==='none'?'block':'none'; }

function addSubject() {
  var code = document.getElementById('nsubj-code') ? document.getElementById('nsubj-code').value.trim() : '';
  var name = document.getElementById('nsubj-name') ? document.getElementById('nsubj-name').value.trim() : '';
  if (!code||!name) { toast('Please fill all fields.', 'e'); return; }
  DB.subjects.push({ code:code, name:name, dept:document.getElementById('nsubj-dept').value, year:parseInt(document.getElementById('nsubj-yr').value), semester:parseInt(document.getElementById('nsubj-sem').value), teacher:document.getElementById('nsubj-tchr').value||'TBA' });
  document.getElementById('add-subject-form').style.display='none';
  renderSubjectTable();
  toast('Subject "'+name+'" added.', 's');
}

function removeSubject(code) {
  if (!confirm('Remove this subject?')) return;
  DB.subjects = DB.subjects.filter(function(s){ return s.code!==code; });
  renderSubjectTable();
  toast('Subject removed.', 's');
}

// ==========================================
// ANALYTICS
// ==========================================

var analyticsCharts = [];

function renderAnalytics() {
  analyticsCharts.forEach(function(c){ c.destroy(); });
  analyticsCharts = [];
  var pg = document.getElementById('page-analytics');
  if (!pg) return;
  var allTotals = DB.students.map(function(s){ return stuTotal(s.id,s.year,s.semester,s.dept); });
  var avg  = allTotals.length ? Math.round(allTotals.reduce(function(a,b){return a+b;},0)/allTotals.length) : 0;
  var pass = allTotals.filter(function(t){ return t>=40; }).length;
  var fail = allTotals.filter(function(t){ return t<40; }).length;
  var dist = allTotals.filter(function(t){ return t>=75; }).length;
  var deptAvgs = DEPTS.map(function(d) {
    var ss = DB.students.filter(function(s){ return s.dept===d; });
    return ss.length ? Math.round(ss.map(function(s){ return stuTotal(s.id,s.year,s.semester,s.dept); }).reduce(function(a,b){return a+b;},0)/ss.length) : 0;
  });
  var gradeDist = {};
  GRADING.forEach(function(g){ gradeDist[g[2]] = allTotals.filter(function(t){ return t>=g[0]&&t<=g[1]; }).length; });

  pg.innerHTML = '<div class="sg">' +
    '<div class="sc"><div class="sl">All Students</div><div class="sv">'+DB.students.length+'</div></div>' +
    '<div class="sc gold"><div class="sl">Avg Score</div><div class="sv">'+avg+'%</div></div>' +
    '<div class="sc blue"><div class="sl">Pass Rate</div><div class="sv">'+(allTotals.length?Math.round(pass/allTotals.length*100):0)+'%</div></div>' +
    '<div class="sc red"><div class="sl">Failures</div><div class="sv">'+fail+'</div></div>' +
    '</div>' +
    '<div class="cg">' +
    '<div class="card"><div class="ch"><div class="ct">Average Score by Department</div></div><canvas id="an-dept-chart" height="200"></canvas></div>' +
    '<div class="card"><div class="ch"><div class="ct">Grade Distribution</div></div><canvas id="an-grade-chart" height="200"></canvas></div>' +
    '</div>' +
    '<div class="card"><div class="ch"><div class="ct">Top 10 Students</div></div>' +
    '<table class="dt"><thead><tr><th>#</th><th>Student</th><th>Department</th><th>Avg Score</th><th>Grade</th></tr></thead><tbody>' +
    DB.students.map(function(s){ return { s:s, t:stuTotal(s.id,s.year,s.semester,s.dept) }; })
      .sort(function(a,b){ return b.t-a.t; }).slice(0,10)
      .map(function(x,i){ var g=grd(x.t); return '<tr><td><strong>'+(i+1)+'</strong></td><td>'+x.s.firstName+' '+x.s.lastName+'</td><td>'+DS[x.s.dept]+'</td><td class="fm">'+x.t.toFixed(1)+'</td><td><span class="gb '+g[4]+'">'+g[2]+'</span></td></tr>'; })
      .join('') +
    '</tbody></table></div>';

  if (typeof Chart !== 'undefined') {
    var c1 = new Chart(document.getElementById('an-dept-chart'), {
      type:'bar',
      data:{ labels:DEPTS.map(function(d){return DS[d];}), datasets:[{ label:'Avg Score', data:deptAvgs, backgroundColor:['#1a5c2e','#c9922a','#1a4a6b','#8b2252','#2d7a4f'], borderRadius:6 }] },
      options:{ responsive:true, plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true,max:100}} }
    });
    analyticsCharts.push(c1);
    var c2 = new Chart(document.getElementById('an-grade-chart'), {
      type:'pie',
      data:{ labels:Object.keys(gradeDist), datasets:[{ data:Object.values(gradeDist), backgroundColor:['#2e7d32','#1565c0','#283593','#f57f17','#e65100','#ad1457','#bf360c','#c62828'] }] },
      options:{ responsive:true, plugins:{legend:{position:'right'}} }
    });
    analyticsCharts.push(c2);
  }
}

// ==========================================
// PARENT PORTAL
// ==========================================

function renderParent() {
  var pg = document.getElementById('page-parent');
  if (!pg) return;
  var prefill = (CU && CU.role === 'parent' && CU.sid) ? CU.sid : '';
  pg.innerHTML = '<div class="pherob"><h2>Parent & Guardian Portal</h2><p>Enter your ward\'s student number to access their academic report</p></div>' +
    '<div class="sbox">' +
    '<div class="fg2" style="margin-bottom:12px"><label>Student Number</label><input id="par-id" value="'+prefill+'" placeholder="e.g. KTI/2024/001" style="font-size:15px"/></div>' +
    '<div class="f2" style="margin-bottom:14px">' +
    '<div class="fg2"><label>Year of Study</label><select id="par-yr"><option value="1">Year 1</option><option value="2" selected>Year 2</option><option value="3">Year 3</option></select></div>' +
    '<div class="fg2"><label>Semester</label><select id="par-sem"><option value="1" selected>Semester 1</option><option value="2">Semester 2</option></select></div>' +
    '</div>' +
    '<button class="btn bg" style="width:100%" onclick="parentLookup()">Access Report</button>' +
    '</div>' +
    '<div id="par-result" style="margin-top:22px"></div>';
  if (prefill) setTimeout(function(){ parentLookup(); }, 200);
}

function parentLookup() {
  var sidEl = document.getElementById('par-id');
  var sid   = sidEl ? sidEl.value.trim() : '';
  var yrEl  = document.getElementById('par-yr'),  semEl = document.getElementById('par-sem');
  var yr    = yrEl  ? parseInt(yrEl.value)  : 1;
  var sem   = semEl ? parseInt(semEl.value) : 1;
  var res   = document.getElementById('par-result');
  if (!sid) { toast('Please enter a student number.', 'e'); return; }
  var stu   = DB.students.find(function(s){ return s.id.toLowerCase() === sid.toLowerCase(); });
  if (!stu) { if(res) res.innerHTML = '<div class="card" style="text-align:center;color:var(--red);max-width:480px;margin:0 auto"><p>No student found with ID <strong>'+sid+'</strong>.</p></div>'; return; }
  var subjs = SUBJ_MAP[stu.dept] || [];
  var rows  = subjs.map(function(subj) {
    var tot = 0;
    ['class_test','assignment','mid_sem','end_sem'].forEach(function(at){ tot += (DB.scores[stu.id+'|'+yr+'|'+sem+'|'+subj+'|'+at]||0)*W[at]; });
    tot = Math.round(tot);
    var g = grd(tot);
    return { subj:subj, tot:tot, g:g };
  });
  var avg = rows.length ? Math.round(rows.reduce(function(a,b){return a+b.tot;},0)/rows.length) : 0;
  var ag  = grd(avg);
  if (!res) return;
  res.innerHTML = '<div class="rprev" id="par-printable" style="max-width:680px;margin:0 auto">' +
    '<div class="rph"><div class="rcrest">KTI</div><div style="flex:1"><div class="rsn">Kokoben Technical Institute</div><div style="font-size:11px;color:var(--muted)">Student Report - Parent View</div></div></div>' +
    '<div style="background:#f0f9f3;border:1px solid #c3e6cb;border-radius:7px;padding:11px 15px;margin-bottom:14px;font-size:13px"><strong>'+stu.firstName+' '+stu.lastName+'</strong> | '+stu.id+' | '+stu.dept+' | Year '+yr+' - Semester '+sem+'</div>' +
    '<table class="rs"><thead><tr><th style="text-align:left">Subject</th><th>Score</th><th>Grade</th><th>Remarks</th></tr></thead><tbody>' +
    rows.map(function(r){ return '<tr><td>'+r.subj+'</td><td style="text-align:center;font-weight:700">'+r.tot+'</td><td style="text-align:center"><span class="gb '+r.g[4]+'">'+r.g[2]+'</span></td><td style="font-size:11px">'+r.g[3]+'</td></tr>'; }).join('') +
    '</tbody><tfoot><tr style="background:var(--g);color:white"><td><strong>Overall Average</strong></td><td style="text-align:center;font-weight:800">'+avg+'</td><td style="text-align:center;font-weight:700">'+ag[2]+'</td><td>'+ag[3]+'</td></tr></tfoot></table>' +
    '<div style="text-align:center;margin-top:14px;display:flex;gap:10px;justify-content:center">' +
    '<button class="btn bgold" onclick="downloadParentPDF()">Download PDF</button>' +
    '<button class="btn bout" onclick="document.getElementById(\'par-result\').innerHTML=\'\'">Close</button>' +
    '</div></div>';
  toast('Report loaded for ' + stu.firstName + ' ' + stu.lastName, 's');
}

function downloadParentPDF() {
  var el = document.getElementById('par-printable');
  if (!el) { toast('Generate report first.', 'e'); return; }
  if (typeof html2pdf === 'undefined') { toast('PDF library not loaded.', 'e'); return; }
  html2pdf().set({ margin:8, filename:'KTI_Report.pdf', html2canvas:{scale:2}, jsPDF:{unit:'mm',format:'a4',orientation:'portrait'} }).from(el).save();
  toast('PDF downloaded!', 's');
}

// ==========================================
// SETTINGS
// ==========================================


// ==========================================
// TOAST NOTIFICATION
// ==========================================

function toast(msg, type) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'toast show ' + (type === 'e' ? 'e' : 's');
  setTimeout(function() { t.className = 'toast'; }, 3500);
}

// ==========================================
// INIT
// ==========================================


// ==========================================
// CSV IMPORT
// ==========================================
function showCSVImport() {
  var existing = document.getElementById('csv-import-panel');
  if (existing) { existing.remove(); return; }
  var pg = document.getElementById('page-students');
  if (!pg) return;
  var panel = document.createElement('div');
  panel.id = 'csv-import-panel';
  panel.className = 'card';
  panel.style.marginTop = '16px';
  panel.innerHTML = '<div class="ch"><div class="ct">Import Students from CSV</div><button class="btn bout bsm" onclick="document.getElementById(\'csv-import-panel\').remove()">Close</button></div>' +
    '<div class="info-box" style="margin-bottom:14px">CSV format required: <strong>StudentID, FirstName, LastName, Department, Year, Semester, Gender, DOB, Phone</strong><br>' +
    'Department must match exactly: Electrical Engineering Technology, Building Construction Technology, Wood Construction Technology, Fashion Designing Technology, Hospitality & Catering Management</div>' +
    '<div style="border:2px dashed var(--border);border-radius:8px;padding:24px;text-align:center;background:#f8faf9;margin-bottom:14px">' +
    '<div style="font-size:36px;margin-bottom:8px">&#128194;</div>' +
    '<div style="font-weight:600;margin-bottom:6px">Drop CSV file here or click to browse</div>' +
    '<input type="file" id="csv-file-input" accept=".csv" style="display:none" onchange="handleCSVFile(this)"/>' +
    '<button class="btn bg" onclick="document.getElementById(\'csv-file-input\').click()">Choose CSV File</button>' +
    '</div>' +
    '<div style="margin-bottom:12px"><strong>Or paste CSV data directly:</strong></div>' +
    '<textarea id="csv-paste" rows="6" style="width:100%;padding:10px;border:1.5px solid var(--border);border-radius:7px;font-family:monospace;font-size:12px;resize:vertical" placeholder="KTI/2025/001,John,Doe,Electrical Engineering Technology,1,1,Male,2005-03-15,0244123456&#10;KTI/2025/002,Jane,Smith,Fashion Designing Technology,1,1,Female,2005-07-22,0244567890"></textarea>' +
    '<div style="margin-top:12px;display:flex;gap:10px">' +
    '<button class="btn bg" onclick="processCSVPaste()">Import from Text</button>' +
    '<button class="btn bout" onclick="downloadCSVTemplate()">&#11015; Download Template</button>' +
    '</div>' +
    '<div id="csv-result" style="margin-top:14px"></div>';
  pg.appendChild(panel);
}

function handleCSVFile(input) {
  var file = input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('csv-paste').value = e.target.result;
    processCSVPaste();
  };
  reader.readAsText(file);
}

function processCSVPaste() {
  var raw = document.getElementById('csv-paste') ? document.getElementById('csv-paste').value.trim() : '';
  if (!raw) { toast('No CSV data to import.', 'e'); return; }
  var lines = raw.split('\n').map(function(l){ return l.trim(); }).filter(function(l){ return l.length > 0; });
  // Skip header row if present
  if (lines[0] && lines[0].toLowerCase().indexOf('studentid') !== -1) lines.shift();
  if (lines[0] && lines[0].toLowerCase().indexOf('firstname') !== -1) lines.shift();
  var added = 0, skipped = 0, errors = [];
  lines.forEach(function(line, idx) {
    var cols = line.split(',').map(function(c){ return c.trim().replace(/^"|"$/g,''); });
    if (cols.length < 7) { errors.push('Row '+(idx+1)+': not enough columns'); return; }
    var sid  = cols[0], fn = cols[1], ln = cols[2], dept = cols[3];
    var yr   = parseInt(cols[4]) || 1;
    var sem  = parseInt(cols[5]) || 1;
    var gen  = cols[6] || 'Male';
    var dob  = cols[7] || '';
    var ph   = cols[8] || '';
    if (!sid || !fn || !ln) { errors.push('Row '+(idx+1)+': missing ID, first or last name'); return; }
    if (DB.students.find(function(s){ return s.id === sid; })) { skipped++; return; }
    if (DEPTS.indexOf(dept) === -1) {
      // Try partial match
      var found = DEPTS.find(function(d){ return d.toLowerCase().indexOf(dept.toLowerCase()) !== -1; });
      if (found) dept = found; else { errors.push('Row '+(idx+1)+': unknown department "'+dept+'"'); return; }
    }
    DB.students.push({ id:sid, firstName:fn, lastName:ln, dept:dept, year:yr, semester:sem, gender:gen, dob:dob, phone:ph });
    added++;
  });
  var res = document.getElementById('csv-result');
  var html = '<div style="padding:12px;border-radius:7px;background:'+(errors.length?'#fff8e1':'#e8f5e9')+';border:1px solid '+(errors.length?'#ffe082':'#c8e6c9')+'">';
  html += '<strong>Import Complete:</strong> '+added+' students added, '+skipped+' skipped (duplicate IDs).';
  if (errors.length) html += '<br><span style="color:var(--red)">'+errors.length+' errors: '+errors.slice(0,5).join('; ')+(errors.length>5?' ...':'')+'</span>';
  html += '</div>';
  if (res) res.innerHTML = html;
  renderStudentTable();
  toast(added + ' students imported successfully.', 's');
}

function downloadCSVTemplate() {
  var header = 'StudentID,FirstName,LastName,Department,Year,Semester,Gender,DOB,Phone\n';
  var sample = 'KTI/2025/001,Kwame,Asante,Electrical Engineering Technology,1,1,Male,2005-03-15,0244123456\n';
  sample    += 'KTI/2025/002,Ama,Boateng,Fashion Designing Technology,1,1,Female,2005-07-22,0244567890\n';
  var blob = new Blob([header+sample], { type:'text/csv' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'KTI_Student_Import_Template.csv';
  a.click();
  toast('Template downloaded.', 's');
}

// ==========================================
// PASSPORT PHOTO UPLOAD
// ==========================================
function showPhotoUpload() {
  var existing = document.getElementById('photo-upload-panel');
  if (existing) { existing.remove(); return; }
  var pg = document.getElementById('page-students');
  if (!pg) return;
  var panel = document.createElement('div');
  panel.id = 'photo-upload-panel';
  panel.className = 'card';
  panel.style.marginTop = '16px';
  panel.innerHTML = '<div class="ch"><div class="ct">Upload Student Passport Photos</div><button class="btn bout bsm" onclick="document.getElementById(\'photo-upload-panel\').remove()">Close</button></div>' +
    '<div class="info-box" style="margin-bottom:14px">Upload a photo for a specific student. The photo will appear on their report card and in the student register. Accepted formats: JPG, PNG. Max size: 2MB.</div>' +
    '<div class="f2" style="margin-bottom:16px">' +
    '<div class="fg2"><label>Student Number</label><input id="photo-sid" placeholder="e.g. KTI/2024/001" oninput="previewPhotoStudent(this.value)"/></div>' +
    '<div class="fg2"><label>Student Name (auto)</label><input id="photo-sname" readonly/></div>' +
    '</div>' +
    '<div style="display:flex;gap:20px;align-items:flex-start;margin-bottom:16px">' +
    '<div style="flex:1;border:2px dashed var(--border);border-radius:8px;padding:20px;text-align:center;background:#f8faf9">' +
    '<div id="photo-preview" style="margin-bottom:12px"><div style="width:80px;height:80px;border-radius:50%;background:var(--border);margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:32px">&#128100;</div></div>' +
    '<input type="file" id="photo-file" accept="image/jpeg,image/png" style="display:none" onchange="handlePhotoFile(this)"/>' +
    '<button class="btn bout" onclick="document.getElementById(\'photo-file\').click()">Choose Photo</button>' +
    '</div>' +
    '<div style="flex:1">' +
    '<div class="info-box">Tips for passport photos:<br>- Clear face, looking straight ahead<br>- Plain background preferred<br>- Good lighting<br>- File under 2MB</div>' +
    '<button class="btn bg" style="width:100%;margin-top:12px" onclick="savePhoto()">Save Photo</button>' +
    '</div>' +
    '</div>' +
    '<div style="border-top:1px solid var(--border);padding-top:14px"><strong>Bulk Photo Upload</strong><div class="muted txt-sm" style="margin:6px 0 12px">Upload multiple photos at once. Files must be named exactly as the student ID (e.g. KTI-2024-001.jpg)</div>' +
    '<input type="file" id="bulk-photo-input" accept="image/*" multiple style="display:none" onchange="handleBulkPhotos(this)"/>' +
    '<button class="btn bout" onclick="document.getElementById(\'bulk-photo-input\').click()">Choose Multiple Photos</button>' +
    '<div id="bulk-photo-result" style="margin-top:10px"></div>' +
    '</div>';
  pg.appendChild(panel);
}

function previewPhotoStudent(sid) {
  var s = DB.students.find(function(x){ return x.id.toLowerCase() === sid.toLowerCase(); });
  var el = document.getElementById('photo-sname');
  if (el) el.value = s ? s.firstName+' '+s.lastName : '';
  // Show existing photo if any
  var prev = document.getElementById('photo-preview');
  if (prev && s && DB.photos[s.id]) {
    prev.innerHTML = '<img src="'+DB.photos[s.id]+'" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid var(--g);margin:0 auto;display:block"/>';
  }
}

var pendingPhotoData = null;

function handlePhotoFile(input) {
  var file = input.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { toast('File too large. Max 2MB.', 'e'); return; }
  var reader = new FileReader();
  reader.onload = function(e) {
    pendingPhotoData = e.target.result;
    var prev = document.getElementById('photo-preview');
    if (prev) prev.innerHTML = '<img src="'+pendingPhotoData+'" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid var(--g);margin:0 auto;display:block"/>';
  };
  reader.readAsDataURL(file);
}

function savePhoto() {
  var sidEl = document.getElementById('photo-sid');
  var sid   = sidEl ? sidEl.value.trim() : '';
  if (!sid)             { toast('Enter a student number first.', 'e'); return; }
  if (!pendingPhotoData){ toast('Choose a photo file first.', 'e'); return; }
  var stu = DB.students.find(function(s){ return s.id.toLowerCase() === sid.toLowerCase(); });
  if (!stu) { toast('Student not found.', 'e'); return; }
  DB.photos[stu.id] = pendingPhotoData;
  pendingPhotoData = null;
  renderStudentTable();
  toast('Photo saved for '+stu.firstName+' '+stu.lastName, 's');
}

function uploadPhotoFor(sid) {
  showPhotoUpload();
  setTimeout(function() {
    var el = document.getElementById('photo-sid');
    if (el) { el.value = sid; previewPhotoStudent(sid); }
  }, 100);
}

function handleBulkPhotos(input) {
  var files = input.files;
  if (!files || !files.length) return;
  var matched = 0, unmatched = [];
  var total = files.length;
  var done  = 0;
  Array.from(files).forEach(function(file) {
    // Filename: KTI-2024-001.jpg -> KTI/2024/001
    var base = file.name.replace(/\.(jpg|jpeg|png)$/i,'');
    var sid  = base.replace(/-/g,'/');
    var stu  = DB.students.find(function(s){ return s.id.toLowerCase() === sid.toLowerCase(); });
    var reader = new FileReader();
    reader.onload = function(e) {
      if (stu) { DB.photos[stu.id] = e.target.result; matched++; }
      else { unmatched.push(file.name); }
      done++;
      if (done === total) {
        renderStudentTable();
        var res = document.getElementById('bulk-photo-result');
        if (res) res.innerHTML = '<div style="padding:10px;background:#e8f5e9;border-radius:6px;font-size:13px"><strong>'+matched+' photos matched & saved.</strong>'+(unmatched.length?' <span style="color:var(--red)">'+unmatched.length+' not matched: '+unmatched.join(', ')+'</span>':'')+'</div>';
        toast(matched+' photos saved.', 's');
      }
    };
    reader.readAsDataURL(file);
  });
}

// ==========================================
// CO-ADMIN MANAGEMENT
// ==========================================
function renderSettings() {
  var pg = document.getElementById('page-settings');
  if (!pg) return;
  var isSuperAdmin = CU && CU.canManageAdmins;

  pg.innerHTML = '<div class="cg">' +

    // School Info
    '<div class="card"><div class="ct" style="margin-bottom:16px">School Information</div>' +
    '<div class="fg2" style="margin-bottom:12px"><label>School Name</label><input value="Kokoben Technical Institute"/></div>' +
    '<div class="fg2" style="margin-bottom:12px"><label>Location</label><input value="Kokoben, Kumasi - Ashanti Region"/></div>' +
    '<div class="fg2" style="margin-bottom:12px"><label>Phone</label><input value="0322-123456"/></div>' +
    '<div class="fg2" style="margin-bottom:14px"><label>Email</label><input value="info@kti.edu.gh"/></div>' +
    '<button class="btn bg" onclick="toast(\'School info saved.\',\'s\')">Save Changes</button></div>' +

    // Assessment Weights
    '<div class="card"><div class="ct" style="margin-bottom:16px">Assessment Weights</div>' +
    '<div class="fg2" style="margin-bottom:10px"><label>Class Test (%)</label><input value="10" type="number"/></div>' +
    '<div class="fg2" style="margin-bottom:10px"><label>Assignment (%)</label><input value="10" type="number"/></div>' +
    '<div class="fg2" style="margin-bottom:10px"><label>Mid-Semester (%)</label><input value="30" type="number"/></div>' +
    '<div class="fg2" style="margin-bottom:14px"><label>End of Semester (%)</label><input value="60" type="number"/></div>' +
    '<button class="btn bg" onclick="toast(\'Weights saved.\',\'s\')">Save Weights</button></div>' +

    '</div>' +

    // Grading scale
    '<div class="card"><div class="ct" style="margin-bottom:16px">Grading Scale (Certificate II)</div>' +
    '<table class="dt"><thead><tr><th>Mark Range</th><th>Grade</th><th>Remarks</th></tr></thead><tbody>' +
    GRADING.map(function(g){ return '<tr><td>'+g[0]+' - '+g[1]+'</td><td><span class="gb '+g[4]+'">'+g[2]+'</span></td><td>'+g[3]+'</td></tr>'; }).join('') +
    '</tbody></table></div>' +

    // All Admins list
    '<div class="card"><div class="ch"><div class="ct">Admin Accounts</div>' +
    (isSuperAdmin ? '<button class="btn bg" onclick="showAddCoAdmin()">+ Add Co-Admin</button>' : '<span class="pill pgold">View Only</span>') +
    '</div>' +
    '<table class="dt"><thead><tr><th>Name</th><th>Email</th><th>Admin Role</th><th>Type</th>' +
    (isSuperAdmin ? '<th>Actions</th>' : '') +
    '</tr></thead><tbody id="admins-tbody"></tbody></table>' +
    '</div>' +

    // Add co-admin form (hidden by default)
    '<div id="add-coadmin-form" style="display:none"><div class="card">' +
    '<div class="ch"><div class="ct">Add Co-Administrator</div></div>' +
    '<div class="info-box">Co-admins can log in and manage the system but cannot create or delete other admins.</div>' +
    '<div class="f2">' +
    '<div class="fg2"><label>Full Name</label><input id="ca-name" placeholder="e.g. Mrs. Grace Amponsah"/></div>' +
    '<div class="fg2"><label>Email</label><input id="ca-email" type="email" placeholder="grace@kti.edu.gh"/></div>' +
    '<div class="fg2"><label>Password</label><input id="ca-pass" type="password" placeholder="Min 6 characters"/></div>' +
    '<div class="fg2"><label>Confirm Password</label><input id="ca-pass2" type="password" placeholder="Repeat password"/></div>' +
    '<div class="fg2"><label>Admin Role / Title</label><select id="ca-role">' +
    '<option>Secretary</option><option>Registrar</option><option>Deputy Principal</option><option>Examination Officer</option><option>HOD</option><option>Other</option>' +
    '</select></div>' +
    '<div class="fg2"><label>Department (optional)</label><select id="ca-dept"><option value="">All Departments</option>' +
    DEPTS.map(function(d){ return '<option>'+d+'</option>'; }).join('') +
    '</select></div>' +
    '</div>' +
    '<div style="margin-top:14px;display:flex;gap:10px">' +
    '<button class="btn bg" onclick="addCoAdmin()">Create Co-Admin Account</button>' +
    '<button class="btn bout" onclick="document.getElementById(\'add-coadmin-form\').style.display=\'none\'">Cancel</button>' +
    '</div></div></div>';

  renderAdminsTable();
}

function renderAdminsTable() {
  var tb = document.getElementById('admins-tbody');
  if (!tb) return;
  var isSuperAdmin = CU && CU.canManageAdmins;
  var allAdmins = ADMINS.map(function(a){ return Object.assign({}, a, {type:'Built-in'}); })
    .concat(CO_ADMINS.map(function(a){ return Object.assign({}, a, {type:'Co-Admin'}); }));
  tb.innerHTML = allAdmins.map(function(a) {
    var isCurrent = CU && CU.email === a.email;
    return '<tr>' +
      '<td><strong>'+a.name+'</strong>'+(isCurrent?' <span class="pill pg" style="font-size:10px">You</span>':'')+'</td>' +
      '<td class="muted txt-sm">'+a.email+'</td>' +
      '<td><span class="pill pgold">'+a.adminRole+'</span></td>' +
      '<td><span class="pill '+(a.type==='Co-Admin'?'pb2':'pg')+'">'+a.type+'</span></td>' +
      (isSuperAdmin ? '<td>'+(a.type==='Co-Admin' ? '<button class="btn bout bsm" style="color:var(--red)" onclick="removeCoAdmin(\''+a.email+'\')">Remove</button>' : '<span class="muted txt-sm">Protected</span>')+'</td>' : '') +
      '</tr>';
  }).join('');
}

function showAddCoAdmin() {
  var f = document.getElementById('add-coadmin-form');
  if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
}

function addCoAdmin() {
  var name  = document.getElementById('ca-name')  ? document.getElementById('ca-name').value.trim()  : '';
  var email = document.getElementById('ca-email') ? document.getElementById('ca-email').value.trim() : '';
  var pass  = document.getElementById('ca-pass')  ? document.getElementById('ca-pass').value.trim()  : '';
  var pass2 = document.getElementById('ca-pass2') ? document.getElementById('ca-pass2').value.trim() : '';
  var arole = document.getElementById('ca-role')  ? document.getElementById('ca-role').value  : 'Secretary';
  if (!name || !email || !pass) { toast('Please fill all required fields.', 'e'); return; }
  if (pass !== pass2)           { toast('Passwords do not match.', 'e'); return; }
  if (pass.length < 6)          { toast('Password must be at least 6 characters.', 'e'); return; }
  var exists = ADMINS.find(function(a){ return a.email === email; }) ||
               CO_ADMINS.find(function(a){ return a.email === email; });
  if (exists) { toast('An account with this email already exists.', 'e'); return; }
  CO_ADMINS.push({ email:email, pass:pass, name:name, role:'admin', adminRole:arole, canManageAdmins:false });
  document.getElementById('add-coadmin-form').style.display = 'none';
  renderAdminsTable();
  toast('Co-admin account created for '+name+'.', 's');
}

function removeCoAdmin(email) {
  if (!confirm('Remove co-admin account for '+email+'?')) return;
  CO_ADMINS = CO_ADMINS.filter(function(a){ return a.email !== email; });
  renderAdminsTable();
  toast('Co-admin removed.', 's');
}


window.onload = function() {
  seed();
  setRole('admin');
};