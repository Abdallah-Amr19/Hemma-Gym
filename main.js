
const NUTRITIONIX_APP_ID = "074d03f7";
const NUTRITIONIX_APP_KEY = "aa0ab19aea703d5bf6d44bc3eec60e69";
const weekdays = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];
const weekdaysArabic = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

const todayISO = () => new Date().toISOString().slice(0, 10);

const loadLS = (k, fallback) => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.warn("LS read error", e);
    return fallback;
  }
};

const saveLS = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    console.warn("LS save error", e);
  }
};


let state = {
  plan: loadLS("gymlife/plan", {
    Saturday: [],
    Sunday: [],
    Monday: [],
    Tuesday: [],
    Wednesday: [],
    Thursday: [],
    Friday: [],
  }),
  logs: loadLS("gymlife/logs", []),
  notes: loadLS("gymlife/notes", ""),
  userNeeds: loadLS("gymlife/userNeeds", {
    gender: "male",
    weight: 70,
    height: 175,
    age: 30,
    activity: "1.55",
    goal: "maintain",
  }),
  workoutPlanName: loadLS("gymlife/workoutPlanName", ""), 
};

const API_KEY = "AIzaSyDOg3QIFHjZHIeynRvy-GZt0xwwsFm-x6k";
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const chatWindow = document.getElementById("chat-window");
const chatToggle = document.getElementById("chat-toggle");
const chatClose = document.getElementById("chat-close");
const typingIndicator = document.getElementById("typing-indicator");
const sendButton = document.getElementById("send-button");


let chatHistory = [];


let savedChats = [];


function loadChatHistory() {
  try {
    const saved = sessionStorage.getItem("gymlife/chatHistory");
    if (saved) {
      chatHistory = JSON.parse(saved);
      renderChatHistory();
    }
  } catch (e) {
    console.warn("خطأ في تحميل محادثات الشات:", e);
    chatHistory = [];
  }
}


function saveChatHistory() {
  try {
    sessionStorage.setItem("gymlife/chatHistory", JSON.stringify(chatHistory));
  } catch (e) {
    console.warn("خطأ في حفظ محادثات الشات:", e);
  }
}


function renderChatHistory() {
  chatBox.innerHTML = "";
  chatHistory.forEach(msg => {
    addMessageToDOM(msg.text, msg.sender, msg.timestamp);
  });
}


function addMessageToDOM(text, sender, timestamp = null) {
  const msg = document.createElement("div");
  msg.classList.add("chat-message", sender);
  
  const messageId = timestamp || Date.now();
  msg.setAttribute("data-message-id", messageId);
  
  msg.innerHTML = `
    <div class="chat-message-actions">
      <button class="chat-message-action-btn" onclick="saveImportantMessage('${messageId}')" title="حفظ رسالة مهمة">
        <i class="fas fa-bookmark"></i>
      </button>
    </div>
    ${text.replace(/\n/g, "<br>")}
  `;
  
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
}


chatToggle.addEventListener("click", () => {
  chatWindow.classList.toggle("active");
});

chatClose.addEventListener("click", () => {
  chatWindow.classList.remove("active");
});


function handleKeyPress(event) {
  if (event.keyCode === 13) {
    sendMessage();
  }
}

async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;


  const userMessage = { text: message, sender: "user", timestamp: Date.now() };
  chatHistory.push(userMessage);
  addMessageToDOM(message, "user");
  saveChatHistory();

  userInput.value = "";
  sendButton.disabled = true;


  const typingMsg = document.createElement("div");
  typingMsg.classList.add("chat-message", "ai");
  typingMsg.id = "typing-indicator-temp";
  typingMsg.innerHTML = `
    <div class="typing-dots">
      <span></span>
      <span></span>
      <span></span>
    </div>
  `;
  chatBox.appendChild(typingMsg);
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=" +
        API_KEY,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    "أنت مساعد لياقة بدنية في تطبيق همّة. قدم إجابات مختصرة ومركزة حول التمارين، التغذية، واللياقة البدنية. " +
                    message,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();
    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "عذراً، لم أتمكن من معالجة طلبك. يرجى المحاولة مرة أخرى.";


    // إزالة typing indicator المؤقت
    const tempTypingIndicator = document.getElementById("typing-indicator-temp");
    if (tempTypingIndicator) {
      tempTypingIndicator.remove();
    }
    

    const aiMessage = { text: reply, sender: "ai", timestamp: Date.now() };
    chatHistory.push(aiMessage);
    addMessageToDOM(reply, "ai");
    saveChatHistory();
  } catch (error) {
    // إزالة typing indicator المؤقت في حالة الخطأ
    const tempTypingIndicator = document.getElementById("typing-indicator-temp");
    if (tempTypingIndicator) {
      tempTypingIndicator.remove();
    }
    
    const errorMessage = "⚠️ عذراً، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.";
    

    const errorMsg = { text: errorMessage, sender: "ai", timestamp: Date.now() };
    chatHistory.push(errorMsg);
    addMessageToDOM(errorMessage, "ai");
    saveChatHistory();
    
    console.error("Error:", error);
  } finally {
    sendButton.disabled = false;
    // إزالة typing indicator المؤقت كضمان إضافي
    const tempTypingIndicator = document.getElementById("typing-indicator-temp");
    if (tempTypingIndicator) {
      tempTypingIndicator.remove();
    }
  }
}


function clearChatHistory() {
  chatHistory = [];
  chatBox.innerHTML = "";
  saveChatHistory();
  showNotification("تم مسح محادثات الشات", "success");
}


function loadSavedChats() {
  try {
    const saved = localStorage.getItem("gymlife/savedChats");
    if (saved) {
      savedChats = JSON.parse(saved);
    }
  } catch (e) {
    console.warn("خطأ في تحميل المحادثات المحفوظة:", e);
    savedChats = [];
  }
}


function saveSavedChats() {
  try {
    localStorage.setItem("gymlife/savedChats", JSON.stringify(savedChats));
  } catch (e) {
    console.warn("خطأ في حفظ المحادثات المحفوظة:", e);
  }
}


function sendQuickQuestion(question) {
  document.getElementById("user-input").value = question;
  sendMessage();
}


function exportChat() {
  if (chatHistory.length === 0) {
    showNotification("لا توجد محادثة للتصدير", "warning");
    return;
  }

  const exportModal = document.getElementById("export-modal");
  if (!exportModal) {
    createExportModal();
  }
  document.getElementById("export-modal").classList.add("active");
}


function createExportModal() {
  const modal = document.createElement("div");
  modal.id = "export-modal";
  modal.className = "export-modal";
  modal.innerHTML = `
    <div class="export-modal-content">
      <div class="export-modal-header">
        <h3><i class="fas fa-download"></i> تصدير المحادثة</h3>
        <button class="export-modal-close" onclick="closeExportModal()">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="export-options">
        <label class="export-option">
          <input type="radio" name="exportFormat" value="text" checked>
          <i class="fas fa-file-alt"></i>
          <span>نص عادي (.txt)</span>
        </label>
        <label class="export-option">
          <input type="radio" name="exportFormat" value="json">
          <i class="fas fa-code"></i>
          <span>JSON (.json)</span>
        </label>
        <label class="export-option">
          <input type="radio" name="exportFormat" value="html">
          <i class="fas fa-file-code"></i>
          <span>HTML (.html)</span>
        </label>
      </div>
      
      <div class="export-preview" id="export-preview"></div>
      
      <div class="export-actions">
        <button class="btn btn-secondary" onclick="closeExportModal()">إلغاء</button>
        <button class="btn" onclick="downloadChat()">تحميل</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  

  const formatInputs = modal.querySelectorAll('input[name="exportFormat"]');
  formatInputs.forEach(input => {
    input.addEventListener('change', updateExportPreview);
  });
  
  updateExportPreview();
}


function updateExportPreview() {
  const selectedFormat = document.querySelector('input[name="exportFormat"]:checked').value;
  const preview = document.getElementById("export-preview");
  
  let content = "";
  const timestamp = new Date().toLocaleString('ar-SA');
  
  switch (selectedFormat) {
    case "text":
      content = `محادثة من تطبيق همّة - ${timestamp}\n`;
      content += "=".repeat(50) + "\n\n";
      chatHistory.forEach(msg => {
        const sender = msg.sender === "user" ? "أنت" : "مساعد همّة";
        const time = new Date(msg.timestamp).toLocaleTimeString('ar-SA');
        content += `[${time}] ${sender}: ${msg.text}\n\n`;
      });
      break;
      
    case "json":
      content = JSON.stringify({
        app: "همّة",
        exportDate: timestamp,
        chatHistory: chatHistory
      }, null, 2);
      break;
      
    case "html":
      content = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>محادثة من تطبيق همّة</title>
    <style>
        body { font-family: 'Tajawal', sans-serif; padding: 20px; background: #f5f7fa; }
        .chat-container { max-width: 800px; margin: 0 auto; }
        .message { margin: 15px 0; padding: 15px; border-radius: 10px; }
        .user { background: #4361ee; color: white; text-align: left; }
        .ai { background: white; color: #333; border: 1px solid #ddd; }
        .timestamp { font-size: 0.8em; opacity: 0.7; margin-bottom: 5px; }
        .header { text-align: center; margin-bottom: 30px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>محادثة من تطبيق همّة</h1>
        <p>تاريخ التصدير: ${timestamp}</p>
    </div>
    <div class="chat-container">`;
      
      chatHistory.forEach(msg => {
        const sender = msg.sender === "user" ? "أنت" : "مساعد همّة";
        const time = new Date(msg.timestamp).toLocaleString('ar-SA');
        content += `
        <div class="message ${msg.sender}">
            <div class="timestamp">${time} - ${sender}</div>
            <div>${msg.text.replace(/\n/g, '<br>')}</div>
        </div>`;
      });
      
      content += `
    </div>
</body>
</html>`;
      break;
  }
  
  preview.textContent = content;
}


function downloadChat() {
  const selectedFormat = document.querySelector('input[name="exportFormat"]:checked').value;
  const content = document.getElementById("export-preview").textContent;
  const timestamp = new Date().toISOString().slice(0, 10);
  
  let filename, mimeType;
  switch (selectedFormat) {
    case "text":
      filename = `همّة-محادثة-${timestamp}.txt`;
      mimeType = "text/plain";
      break;
    case "json":
      filename = `همّة-محادثة-${timestamp}.json`;
      mimeType = "application/json";
      break;
    case "html":
      filename = `همّة-محادثة-${timestamp}.html`;
      mimeType = "text/html";
      break;
  }
  
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  closeExportModal();
  showNotification("تم تحميل المحادثة بنجاح!", "success");
}


function closeExportModal() {
  document.getElementById("export-modal").classList.remove("active");
}


function saveImportantMessage(messageId) {
  const message = chatHistory.find(msg => msg.timestamp.toString() === messageId);
  if (message) {
    const savedMessage = {
      ...message,
      savedAt: Date.now(),
      id: Date.now().toString()
    };
    savedChats.push(savedMessage);
    saveSavedChats();
    renderSavedChats(); 
    showNotification("تم حفظ الرسالة في المحادثات المهمة", "success");
  }
}


function renderSavedChats() {
  const container = document.getElementById("savedChatsContainer");
  
  if (savedChats.length === 0) {
    container.innerHTML = `
      <div class="no-saved-chats">
        <i class="fas fa-bookmark"></i>
        <h3>لا توجد محادثات محفوظة</h3>
        <p>احفظ الرسائل المهمة من الشات لتراها هنا</p>
      </div>
    `;
    return;
  }

  container.innerHTML = savedChats
    .sort((a, b) => b.savedAt - a.savedAt) 
    .map(chat => {
      const savedDate = new Date(chat.savedAt).toLocaleString('ar-SA');
      const originalDate = new Date(chat.timestamp).toLocaleString('ar-SA');
      const sender = chat.sender === "user" ? "أنت" : "مساعد همّة";
      
      return `
        <div class="saved-chat-item">
          <div class="saved-chat-header">
            <div class="saved-chat-sender">
              <i class="fas fa-${chat.sender === "user" ? "user" : "robot"}"></i>
              ${sender}
            </div>
            <div class="saved-chat-date">
              محفوظة: ${savedDate}
            </div>
          </div>
          <div class="saved-chat-content">
            ${chat.text.replace(/\n/g, "<br>")}
          </div>
          <div class="saved-chat-actions">
            <button class="saved-chat-action-btn" onclick="copySavedMessage('${chat.id}')" title="نسخ الرسالة">
              <i class="fas fa-copy"></i> نسخ
            </button>
            <button class="saved-chat-action-btn" onclick="restoreSavedMessage('${chat.id}')" title="إرسال في الشات">
              <i class="fas fa-paper-plane"></i> إرسال
            </button>
            <button class="saved-chat-action-btn delete" onclick="deleteSavedMessage('${chat.id}')" title="حذف">
              <i class="fas fa-trash"></i> حذف
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}


function copySavedMessage(chatId) {
  const chat = savedChats.find(c => c.id === chatId);
  if (chat) {
    navigator.clipboard.writeText(chat.text).then(() => {
      showNotification("تم نسخ الرسالة إلى الحافظة", "success");
    }).catch(() => {
      showNotification("فشل في نسخ الرسالة", "error");
    });
  }
}


function restoreSavedMessage(chatId) {
  const chat = savedChats.find(c => c.id === chatId);
  if (chat) {
    document.getElementById("user-input").value = chat.text;

    if (!document.getElementById("chat-window").classList.contains("active")) {
      document.getElementById("chat-window").classList.add("active");
    }
    showNotification("تم إدراج الرسالة في الشات", "info");
  }
}


function deleteSavedMessage(chatId) {
  if (confirm("هل أنت متأكد من حذف هذه الرسالة المحفوظة؟")) {
    savedChats = savedChats.filter(c => c.id !== chatId);
    saveSavedChats();
    renderSavedChats();
    showNotification("تم حذف الرسالة المحفوظة", "success");
  }
}


document.addEventListener("DOMContentLoaded", function () {

  initTabs();
  initPlanner();
  initLogger();
  initCalories();
  initNeeds(); 
  initProgress();
  initNotes();


  renderPlan();
  renderLogs();
  renderProgressChart();


  document.getElementById("logDate").value = todayISO();


  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
  });
  document.getElementById("exerciseDay").value = today;


  document.getElementById("userGender").value = state.userNeeds.gender;
  document.getElementById("userWeight").value = state.userNeeds.weight;
  document.getElementById("userHeight").value = state.userNeeds.height;
  document.getElementById("userAge").value = state.userNeeds.age;
  document.getElementById("userActivity").value =
    state.userNeeds.activity;
  document.getElementById("userGoal").value = state.userNeeds.goal;


  document.getElementById("workoutPlanName").value = state.workoutPlanName;
  updateWorkoutPlanTitle();


  if (
    state.userNeeds.weight &&
    state.userNeeds.height &&
    state.userNeeds.age
  ) {
    calculateDailyNeeds(false); 
  }


  loadChatHistory();
  loadSavedChats();
  

  document.getElementById("export-chat").addEventListener("click", exportChat);
  document.getElementById("clear-chat").addEventListener("click", clearChatHistory);
  

  renderSavedChats();
});


function initTabs() {
  const tabTriggers = document.querySelectorAll(".tab-trigger");
  const tabContents = document.querySelectorAll(".tab-content");

  tabTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const tabId = trigger.getAttribute("data-tab");


      tabTriggers.forEach((t) => t.classList.remove("active"));
      tabContents.forEach((c) => c.classList.remove("active"));


      trigger.classList.add("active");
      document.getElementById(tabId).classList.add("active");
    });
  });
}

// Planner functions
function initPlanner() {
  document
    .getElementById("addExerciseBtn")
    .addEventListener("click", addExerciseToPlan);
  

  document
    .getElementById("workoutPlanName")
    .addEventListener("input", updateWorkoutPlanName);
}


function updateWorkoutPlanName() {
  const planName = document.getElementById("workoutPlanName").value.trim();
  state.workoutPlanName = planName;
  saveLS("gymlife/workoutPlanName", state.workoutPlanName);
  updateWorkoutPlanTitle();
}


function updateWorkoutPlanTitle() {
  const titleElement = document.getElementById("workoutPlanTitle");
  const planName = state.workoutPlanName.trim();
  
  if (planName) {
    titleElement.textContent = planName;
  } else {
    titleElement.textContent = "جدول التمارين الأسبوعي";
  }
}

function addExerciseToPlan() {
  const day = document.getElementById("exerciseDay").value;
  const name = document.getElementById("exerciseName").value.trim();
  const notes = document.getElementById("exerciseNotes").value.trim();

  if (!name) {
    alert("يرجى إدخال اسم التمرين");
    return;
  }

  const ex = {
    id: Date.now().toString(),
    name: name,
    notes: notes,
  };

  state.plan[day] = [...state.plan[day], ex];
  saveLS("gymlife/plan", state.plan);


  document.getElementById("exerciseName").value = "";
  document.getElementById("exerciseNotes").value = "";


  renderPlan();


  showNotification("تم إضافة التمرين بنجاح!", "success");
}

function removeExercise(day, id) {
  state.plan[day] = state.plan[day].filter((e) => e.id !== id);
  saveLS("gymlife/plan", state.plan);
  renderPlan();


  showNotification("تم حذف التمرين بنجاح!", "success");
}

function renderPlan() {
  const planContainer = document.getElementById("planContainer");
  planContainer.innerHTML = "";

  weekdays.forEach((day) => {
    const dayExercises = state.plan[day] || [];
    const dayIndex = weekdays.indexOf(day);

    const dayCard = document.createElement("div");
    dayCard.className = "card";
    dayCard.innerHTML = `
              <div class="card-header">
                  <h2 class="card-title">
                      <i class="fas fa-calendar-day"></i>
                      ${weekdaysArabic[dayIndex]}
                      <span class="badge badge-secondary">${
                        dayExercises.length
                      }</span>
                  </h2>
              </div>
              <div class="card-content">
                  ${
                    dayExercises.length === 0
                      ? '<p class="text-center" style="color: var(--gray); padding: 20px 0;">لا يوجد تمارين لهذا اليوم.</p>'
                      : dayExercises
                          .map(
                            (ex) => `
                          <div class="exercise-item animate-in">
                              <div class="exercise-info">
                                  <h3>${ex.name}</h3>
                                  ${ex.notes ? `<p>${ex.notes}</p>` : ""}
                              </div>
                              <button class="btn-ghost" onclick="removeExercise('${day}', '${
                              ex.id
                            }')" title="حذف">
                                  <i class="fas fa-trash"></i>
                              </button>
                          </div>
                      `
                          )
                          .join("")
                  }
              </div>
          `;

    planContainer.appendChild(dayCard);
  });
}

// Logger functions
function initLogger() {
  document
    .getElementById("addLogBtn")
    .addEventListener("click", addLogEntry);
}

function addLogEntry() {
  const date = document.getElementById("logDate").value;
  const exercise = document.getElementById("logExercise").value.trim();
  const reps = Number(document.getElementById("logReps").value);
  const weight = Number(document.getElementById("logWeight").value);

  if (!exercise || !reps || !weight) {
    alert("يرجى ملء جميع الحقول");
    return;
  }

  const entryId = Date.now().toString();
  const newEntry = {
    id: entryId,
    date: date,
    exercise: exercise,
    sets: [{ reps, weight }],
  };


  const existingIndex = state.logs.findIndex(
    (l) => l.date === newEntry.date && l.exercise === newEntry.exercise
  );

  if (existingIndex >= 0) {
    state.logs[existingIndex].sets.push({ reps, weight });
  } else {
    state.logs.push(newEntry);
  }

  saveLS("gymlife/logs", state.logs);


  document.getElementById("logReps").value = "";
  document.getElementById("logWeight").value = "";


  renderLogs();
  renderProgressChart();


  showNotification("تم إضافة المجموعة بنجاح!", "success");
}

function removeLogEntry(id) {
  state.logs = state.logs.filter((l) => l.id !== id);
  saveLS("gymlife/logs", state.logs);
  renderLogs();
  renderProgressChart();


  showNotification("تم حذف السجل بنجاح!", "success");
}

function renderLogs() {
  const logsContainer = document.getElementById("logsContainer");

  if (state.logs.length === 0) {
    logsContainer.innerHTML =
      '<p class="text-center" style="color: var(--gray); padding: 20px 0;">ابدأ بإضافة أول مجموعة ✅</p>';
    return;
  }

  logsContainer.innerHTML = state.logs
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      (log) => `
              <div class="log-item animate-in">
                  <div class="log-header">
                      <div>
                          <div class="log-title">${log.exercise}</div>
                          <div class="log-date">${log.date}</div>
                      </div>
                      <button class="btn-ghost" onclick="removeLogEntry('${
                        log.id
                      }')">
                          <i class="fas fa-trash"></i>
                      </button>
                  </div>
                  <div class="sets-container">
                      ${log.sets
                        .map(
                          (set, i) => `
                          <span class="set-badge">المجموعة ${i + 1}: ${
                            set.reps
                          } تكرار @ ${set.weight} كجم</span>
                      `
                        )
                        .join("")}
                  </div>
              </div>
          `
    )
    .join("");
}

// Calories functions
function initCalories() {
  document
    .getElementById("calculateCaloriesBtn")
    .addEventListener("click", fetchCalories);
}

async function fetchCalories() {
  const foodName = document.getElementById("foodName").value.trim();
  const grams = document.getElementById("foodGrams").value;

  if (!foodName) {
    showNotification("يرجى إدخال اسم الطعام", "error");
    return;
  }

  if (!grams || isNaN(grams) || grams <= 0) {
    showNotification("يرجى إدخال وزن صحيح بالجرام", "error");
    return;
  }


  if (NUTRITIONIX_APP_ID === "d" || NUTRITIONIX_APP_KEY === "mv") {
    showNotification(
      "يجب إضافة مفاتيح Nutritionix API للحصول على بيانات حقيقية",
      "warning"
    );


    const mockData = {
      name: foodName,
      grams: Number(grams),
      calories: Math.round(Number(grams) * 1.5),
      protein: Math.round(Number(grams) * 0.2),
      fat: Math.round(Number(grams) * 0.05),
      carbs: Math.round(Number(grams) * 0.1),
    };

    displayNutritionResult(mockData);
    return;
  }

  try {
    showNotification("جاري حساب السعرات...", "info");

    const res = await fetch(
      "https://trackapi.nutritionix.com/v2/natural/nutrients",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-id": NUTRITIONIX_APP_ID,
          "x-app-key": NUTRITIONIX_APP_KEY,
        },
        body: JSON.stringify({ query: `${grams}g of ${foodName}` }),
      }
    );

    if (!res.ok) {
      throw new Error(`خطأ في API: ${res.status}`);
    }

    const data = await res.json();

    if (data.foods && data.foods[0]) {
      const f = data.foods[0];
      const result = {
        name: f.food_name,
        grams: Number(grams),
        calories: f.nf_calories,
        protein: f.nf_protein,
        fat: f.nf_total_fat,
        carbs: f.nf_total_carbohydrate,
      };

      displayNutritionResult(result);
      showNotification("تم حساب السعرات بنجاح!", "success");
    } else {
      showNotification(
        "لم يتم العثور على بيانات للطعام المطلوب",
        "error"
      );
    }
  } catch (error) {
    console.error("Error fetching nutrition data:", error);
    showNotification(
      "فشل في الاتصال بالخادم. تأكد من صحة مفاتيح API",
      "error"
    );
  }
}

function displayNutritionResult(data) {
  const resultElement = document.querySelector(".nutrition-result");
  resultElement.innerHTML = `
          <h3><i class="fas fa-utensils"></i> ${data.name} (${
    data.grams
  } غرام)</h3>
          <div class="nutrition-grid">
              <div class="nutrition-item">
                  <div class="nutrition-value">${data.calories.toFixed(
                    0
                  )}</div>
                  <div class="nutrition-label">السعرات</div>
              </div>
              <div class="nutrition-item">
                  <div class="nutrition-value">${data.protein.toFixed(
                    1
                  )}g</div>
                  <div class="nutrition-label">البروتين</div>
              </div>
              <div class="nutrition-item">
                  <div class="nutrition-value">${data.fat.toFixed(
                    1
                  )}g</div>
                  <div class="nutrition-label">الدهون</div>
              </div>
              <div class="nutrition-item">
                  <div class="nutrition-value">${data.carbs.toFixed(
                    1
                  )}g</div>
                  <div class="nutrition-label">الكربوهيدرات</div>
              </div>
          </div>
      `;
}


function initNeeds() {
  document
    .getElementById("calculateNeedsBtn")
    .addEventListener("click", calculateDailyNeeds);
}

function calculateDailyNeeds(showSuccessMessage = true) {
  const gender = document.getElementById("userGender").value;
  const weight = parseFloat(document.getElementById("userWeight").value);
  const height = parseFloat(document.getElementById("userHeight").value);
  const age = parseInt(document.getElementById("userAge").value);
  const activity = parseFloat(
    document.getElementById("userActivity").value
  );
  const goal = document.getElementById("userGoal").value;


  if (!weight || !height || !age) {
    showNotification("يرجى إدخال جميع البيانات المطلوبة", "error");
    return;
  }


  state.userNeeds = { gender, weight, height, age, activity, goal };
  saveLS("gymlife/userNeeds", state.userNeeds);


  let bmr;
  if (gender === "male") {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }


  let tdee = bmr * activity;


  let calorieNeeds;
  switch (goal) {
    case "loss":
      calorieNeeds = tdee - 500; 
      break;
    case "gain":
      calorieNeeds = tdee + 500; 
      break;
    default:
      calorieNeeds = tdee; 
  }


  const proteinNeedsMin = weight * 1.6;
  const proteinNeedsMax = weight * 2.2;
  const proteinNeeds = weight * 2; 


  const fatCalories = calorieNeeds * 0.25; 
  const fatNeeds = fatCalories / 9; 


  const proteinCalories = proteinNeeds * 4;   
  const remainingCalories =
    calorieNeeds - (proteinCalories + fatCalories);
  const carbsNeeds = remainingCalories / 4; 


  document.getElementById("caloriesNeeds").textContent =
    Math.round(calorieNeeds);
  document.getElementById("proteinNeeds").textContent = `${Math.round(
    proteinNeeds
  )}g (${Math.round(proteinNeedsMin)}-${Math.round(proteinNeedsMax)}g)`;
  document.getElementById("carbsNeeds").textContent = `${Math.round(
    carbsNeeds
  )}g`;
  document.getElementById("fatNeeds").textContent = `${Math.round(
    fatNeeds
  )}g`;


  if (showSuccessMessage) {
    showNotification("تم حساب احتياجاتك اليومية بنجاح!", "success");
  }
}

// Progress functions
function initProgress() {

}

function prepareChartData() {
  const byDate = {};

  for (const l of state.logs) {
    const date = l.date;
    let total = 0;
    let setsCount = 0;

    for (const s of l.sets) {
      total += s.weight;
      setsCount += 1;
    }

    const avgW = setsCount ? total / setsCount : 0;

    if (!byDate[date]) byDate[date] = { date, points: [] };
    byDate[date].points.push(avgW);
  }

  const out = Object.values(byDate)
    .map((row) => ({
      date: row.date,
      avgWeight: row.points.length
        ? row.points.reduce((a, b) => a + b, 0) / row.points.length
        : 0,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return out;
}

function renderProgressChart() {
  const chartData = prepareChartData();
  const ctx = document.getElementById("progressChart").getContext("2d");

  if (window.progressChartInstance) {
    window.progressChartInstance.destroy();
  }

  if (chartData.length === 0) {
    document.getElementById("progressChart").parentElement.innerHTML =
      '<p class="text-center" style="color: var(--gray); padding: 40px 0;">سجّل بعض المجموعات لتظهر الرسوم البيانية.</p>';
    return;
  }

  window.progressChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: chartData.map((d) => d.date),
      datasets: [
        {
          label: "متوسط الوزن (كجم)",
          data: chartData.map((d) => d.avgWeight),
          borderColor: "#4361ee",
          backgroundColor: "rgba(67, 97, 238, 0.1)",
          tension: 0.4,
          fill: true,
          pointBackgroundColor: "#4361ee",
          pointBorderColor: "#fff",
          pointRadius: 5,
          pointHoverRadius: 7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: "rgba(0, 0, 0, 0.05)",
          },
        },
        x: {
          grid: {
            color: "rgba(0, 0, 0, 0.05)",
          },
        },
      },
      plugins: {
        legend: {
          labels: {
            font: {
              family: "Tajawal",
            },
          },
        },
      },
    },
  });
}

// Notes functions
function initNotes() {
  const notesTextarea = document.getElementById("generalNotes");
  notesTextarea.value = state.notes;

  notesTextarea.addEventListener("input", function () {
    state.notes = this.value;
    saveLS("gymlife/notes", state.notes);
  });
}

// Helper function to show notifications
function showNotification(message, type = "success") {

  const notification = document.createElement("div");


  let bgColor;
  switch (type) {
    case "error":
      bgColor = "#f87171"; 
      break;
    case "warning":
      bgColor = "#fbbf24"; 
      break;
    case "info":
      bgColor = "#60a5fa"; 
      break;
    default:
      bgColor = "#4ade80"; 
  }

  notification.style.cssText = `
          position: fixed;
          bottom: 20px;
          right: 20px;
          background: ${bgColor};
          color: white;
          padding: 15px 20px;
          border-radius: 10px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          z-index: 1000;
          animation: fadeIn 0.3s ease;
          max-width: 300px;
      `;
  notification.textContent = message;


  document.body.appendChild(notification);


  setTimeout(() => {
    notification.style.animation = "fadeOut 0.3s ease";
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 3000);
}
