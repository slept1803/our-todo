
// ToDoの追加・完了・削除・リマインダー・一言日記

const STORAGE_KEY = 'class-todo-items-v1';
const DIARY_STORAGE_KEY = 'class-todo-diary-v1';

// ToDo関連
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

// リマインダー関連
const reminderToggle = document.getElementById('reminder-toggle');
const reminderPanel = document.getElementById('reminder-panel');
const reminderDate = document.getElementById('reminder-date');
const notificationButton = document.getElementById('notification-button');
const notificationStatus = document.getElementById('notification-status');

// 一言日記関連
const diaryToggle = document.getElementById('diary-toggle');
const diaryPanel = document.getElementById('diary-panel');
const diaryInput = document.getElementById('diary-input');
const diarySave = document.getElementById('diary-save');
const diaryList = document.getElementById('diary-list');
const diaryEmpty = document.getElementById('diary-empty');

// データの読み込み
let todos = loadTodos();
let diaryEntries = loadDiary();

// 初期表示
render();
renderDiary();

// ------------------------------
// リマインダー設定欄
// ------------------------------

reminderToggle.addEventListener('click', () => {
  const isHidden = reminderPanel.hidden;

  reminderPanel.hidden = !isHidden;

  reminderToggle.setAttribute(
    'aria-expanded',
    String(isHidden)
  );
});

// 通知の許可を取得
notificationButton.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    notificationStatus.textContent =
      'このブラウザは通知に対応していません。';
    return;
  }

  try {
    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
      notificationStatus.textContent =
        '通知が許可されました！';

      checkReminders();
    } else {
      notificationStatus.textContent =
        '通知が許可されていません。ブラウザの設定を確認してください。';
    }
  } catch {
    notificationStatus.textContent =
      '通知の設定に失敗しました。';
  }
});

// ------------------------------
// ToDoの追加
// ------------------------------

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  const reminderAt = reminderDate.value;

  // 過去の日時は登録しない
  if (
    reminderAt &&
    new Date(reminderAt).getTime() <= Date.now()
  ) {
    alert('リマインダーには未来の日時を設定してください。');
    return;
  }

  todos.push({
    id: crypto.randomUUID(),
    text: text,
    completed: false,
    reminderAt: reminderAt || null,
    notified: false
  });

  input.value = '';
  reminderDate.value = '';

  saveAndRender();

  input.focus();
});

// ------------------------------
// ToDoの読み込み・保存
// ------------------------------

function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    return Array.isArray(stored)
      ? stored.map(todo => ({
          ...todo,
          completed: Boolean(todo.completed),
          reminderAt: todo.reminderAt || null,
          notified: Boolean(todo.notified)
        }))
      : [];
  } catch {
    return [];
  }
}

function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}

// ------------------------------
// ToDoの日時表示
// ------------------------------

function formatReminderDate(dateString) {
  const date = new Date(dateString);

  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

// ------------------------------
// ToDo一覧の表示
// ------------------------------

function render() {
  list.replaceChildren();

  for (const todo of todos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // ToDoの内容
    const content = document.createElement('div');

    content.className = 'todo-content';

    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    content.append(text);

    // リマインダー日時
    if (todo.reminderAt) {
      const reminder = document.createElement('span');

      reminder.className = 'reminder-time';

      reminder.textContent =
        '◷ ' + formatReminderDate(todo.reminderAt);

      content.append(reminder);
    }

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      todo.text + 'を削除'
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveAndRender();
    });

    item.append(check, content, deleteButton);

    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
}

// ------------------------------
// リマインダーの確認
// ------------------------------

function checkReminders() {
  if (!('Notification' in window)) return;

  if (Notification.permission !== 'granted') return;

  const now = Date.now();
  let changed = false;

  for (const todo of todos) {
    if (!todo.reminderAt) continue;
    if (todo.completed) continue;
    if (todo.notified) continue;

    const reminderTime = new Date(
      todo.reminderAt
    ).getTime();

    if (Number.isNaN(reminderTime)) continue;

    if (reminderTime <= now) {
      new Notification('ToDoリマインダー', {
        body: '「' + todo.text + '」の時間だよ！'
      });

      todo.notified = true;
      changed = true;
    }
  }

  if (changed) {
    saveAndRender();
  }
}

// ------------------------------
// 一言日記の表示・非表示
// ------------------------------

diaryToggle.addEventListener('click', () => {
  const isHidden = diaryPanel.hidden;

  diaryPanel.hidden = !isHidden;

  diaryToggle.setAttribute(
    'aria-expanded',
    String(isHidden)
  );

  if (isHidden) {
    diaryInput.focus();
  }
});

// ------------------------------
// 一言日記の読み込み
// ------------------------------

function loadDiary() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(DIARY_STORAGE_KEY) || '[]'
    );

    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

// ------------------------------
// 一言日記の保存
// ------------------------------

function saveDiary() {
  localStorage.setItem(
    DIARY_STORAGE_KEY,
    JSON.stringify(diaryEntries)
  );

  renderDiary();
}

// 日記を追加する
diarySave.addEventListener('click', () => {
  const text = diaryInput.value.trim();

  if (!text) {
    alert('日記を入力してください！');
    diaryInput.focus();
    return;
  }

  diaryEntries.unshift({
    id: crypto.randomUUID(),
    text: text,
    date: new Date().toISOString()
  });

  saveDiary();

  diaryInput.value = '';
});

// ------------------------------
// 一言日記の一覧表示
// ------------------------------

function renderDiary() {
  diaryList.replaceChildren();

  for (const entry of diaryEntries) {
    const item = document.createElement('li');

    item.className = 'diary-item';

    // 日付
    const date = document.createElement('span');

    date.className = 'diary-date';

    date.textContent = new Intl.DateTimeFormat('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(entry.date));

    // 日記の文章
    const text = document.createElement('span');

    text.className = 'diary-text';
    text.textContent = entry.text;

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'diary-delete-button';
    deleteButton.textContent = 'この日記を削除';

    deleteButton.addEventListener('click', () => {
      diaryEntries = diaryEntries.filter(
        diary => diary.id !== entry.id
      );

      saveDiary();
    });

    item.append(date, text, deleteButton);

    diaryList.append(item);
  }

  diaryEmpty.hidden = diaryEntries.length > 0;
}

// ------------------------------
// リマインダーの定期確認
// ------------------------------

// 起動時に確認
checkReminders();

// 10秒ごとに確認
setInterval(checkReminders, 10000);
