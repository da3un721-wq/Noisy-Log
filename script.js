const YEAR = 2026;
let currentMonth = 1;
let selectedDateKey = null;

// 데이터 구조: { '2026-1-15': { text: "내용", backspace: 5 } }
let diaryData = JSON.parse(localStorage.getItem('noisyLogData')) || {};

// 페이지 전환
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
}

function goToMonth(month) {
    currentMonth = month;
    // 이미지 경로 수정
    document.getElementById('month-title-img').src = `./assets/${month}.png`;
    document.getElementById('month-title-img').alt = `${month}월`;
    
    renderCalendar();
    showPage('page2');
}

function goBack(pageId) { showPage(pageId); }

// 달력 렌더링 (노이즈 확산 로직 포함)
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = "";

    const firstDay = new Date(YEAR, currentMonth - 1, 1).getDay();
    let startOffset = firstDay === 0 ? 6 : firstDay - 1;
    const lastDate = new Date(YEAR, currentMonth, 0).getDate();

    // 빈 칸
    for(let i=0; i<startOffset; i++) {
        let div = document.createElement('div');
        div.className = 'day-cell';
        grid.appendChild(div);
    }

    // 날짜 칸
    for(let day=1; day<=lastDate; day++) {
        let cell = document.createElement('div');
        cell.className = 'day-cell';
        
        let numSpan = document.createElement('span');
        numSpan.className = 'day-number';
        numSpan.innerText = day;
        cell.appendChild(numSpan);

        let key = `${YEAR}-${currentMonth}-${day}`;

        // 노이즈 표시 로직 (최대치 150회)
        if (diaryData[key] && diaryData[key].backspace > 0) {
            let count = diaryData[key].backspace;
            const MAX_BACKSPACE = 150; 
            let ratio = Math.min(count / MAX_BACKSPACE, 1.0);
            
            let noise = document.createElement('div');
            noise.className = 'noise-overlay';
            
            let spreadSize = 20 + (ratio * 130); 
            noise.style.opacity = 0.4 + (ratio * 0.6);
            
            const maskStyle = `radial-gradient(circle, black ${Math.max(0, spreadSize - 30)}%, transparent ${spreadSize}%)`;
            noise.style.webkitMaskImage = maskStyle;
            noise.style.maskImage = maskStyle;

            cell.appendChild(noise);
        }

        cell.onclick = () => openDiary(key);
        grid.appendChild(cell);
    }
}

// === 일기장 로직 ===
let sessionBackspace = 0; 

function openDiary(key) {
    selectedDateKey = key;
    showPage('page3');
    
    const input = document.getElementById('real-input');
    const mirror = document.getElementById('mirror-layer');
    const trace = document.getElementById('trace-layer');

    // 초기화
    input.value = "";
    mirror.innerHTML = "";
    trace.innerHTML = "";
    sessionBackspace = 0;

    // 저장된 글 불러오기
    if (diaryData[key]) {
        input.value = diaryData[key].text;
    }
    
    updateMirror(); 
    setTimeout(() => input.focus(), 100);
}

function updateMirror() {
    const input = document.getElementById('real-input');
    const mirror = document.getElementById('mirror-layer');
    const text = input.value;
    const lines = text.split('\n');
    let html = '';
    
    lines.forEach((line, index) => {
        if (index === lines.length - 1) {
            html += `<span class="blind-text">${line}</span>`;
        } else {
            html += `<span>${line}</span><br>`; 
        }
    });
    mirror.innerHTML = html;
}

const inputArea = document.getElementById('real-input');

inputArea.addEventListener('input', () => {
    updateMirror();
});

inputArea.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace') {
        if (inputArea.selectionStart > 0) {
            const cursorPos = inputArea.selectionStart;
            const charToDelete = inputArea.value.substring(cursorPos - 1, cursorPos);
            createTrace(charToDelete, cursorPos - 1);
            sessionBackspace++;
        }
    }
});

function saveAndExit() {
    let oldData = diaryData[selectedDateKey] || { text: "", backspace: 0 };
    
    diaryData[selectedDateKey] = {
        text: document.getElementById('real-input').value,
        backspace: oldData.backspace + sessionBackspace
    };
    
    localStorage.setItem('noisyLogData', JSON.stringify(diaryData));
    goToMonth(currentMonth);
}

function createTrace(char, index) {
    const traceLayer = document.getElementById('trace-layer');
    const input = document.getElementById('real-input');
    
    const textUpToChar = input.value.substring(0, index);
    const measurer = document.createElement('div');
    
    measurer.style.fontFamily = "'Orbit', sans-serif";
    measurer.style.fontSize = "20px";
    measurer.style.lineHeight = "40px";
    measurer.style.padding = "0 10px"; 
    measurer.style.whiteSpace = "pre-wrap";
    measurer.style.wordBreak = "break-all";
    measurer.style.width = input.clientWidth + "px";
    measurer.style.position = "absolute";
    measurer.style.visibility = "hidden";
    
    measurer.innerText = textUpToChar;
    
    const charSpan = document.createElement('span');
    charSpan.innerText = char;
    measurer.appendChild(charSpan);
    document.body.appendChild(measurer);
    
    const top = charSpan.offsetTop; 
    const left = charSpan.offsetLeft;
    
    document.body.removeChild(measurer); 
    
    const ghost = document.createElement('span');
    ghost.innerText = char;
    ghost.className = 'trace-char';
    ghost.style.left = left + "px";
    ghost.style.top = top + "px";
    ghost.style.transform = `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)`;
    
    traceLayer.appendChild(ghost);
}

// === [추가] 데이터 초기화 함수 ===
function resetData() {
    if (confirm("정말 모든 데이터를 삭제하시겠습니까? (복구 불가)")) {
        localStorage.removeItem('noisyLogData');
        diaryData = {}; // 메모리 상 데이터도 초기화
        alert("모든 데이터가 초기화되었습니다.");
    }
}