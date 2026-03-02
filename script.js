(() => {
  // ===== DOM ELEMENTS =====
  const salaryInput = document.getElementById("salaryInput");
  const startBtn = document.getElementById("startBtn");
  const setupPanel = document.getElementById("setupPanel");
  const counterPanel = document.getElementById("counterPanel");
  const amountValue = document.getElementById("amountValue");
  const earningsDisplay = document.getElementById("earningsDisplay");
  const perSecond = document.getElementById("perSecond");
  const currentTime = document.getElementById("currentTime");
  const progressBar = document.getElementById("progressBar");
  const progressText = document.getElementById("progressText");
  const dailyRate = document.getElementById("dailyRate");
  const hourlyRate = document.getElementById("hourlyRate");
  const minuteRate = document.getElementById("minuteRate");
  const monthlyDisplay = document.getElementById("monthlyDisplay");
  const statusIndicator = document.getElementById("statusIndicator");
  const resetBtn = document.getElementById("resetBtn");
  const milestonePopup = document.getElementById("milestonePopup");
  const milestoneText = document.getElementById("milestoneText");
  const coinContainer = document.getElementById("coinContainer");
  const particles = document.getElementById("particles");
  const btnUAH = document.getElementById("btnUAH");
  const btnEUR = document.getElementById("btnEUR");
  const inputCurrencyIcon = document.getElementById("inputCurrencyIcon");
  const convertHint = document.getElementById("convertHint");
  const convertedPreview = document.getElementById("convertedPreview");
  const rateDisplayEl = document.getElementById("rateDisplay");
  const earningsSecondary = document.getElementById("earningsSecondary");
  const amountValueEur = document.getElementById("amountValueEur");

  // ===== CONSTANTS =====
  const SHIFT_START = 8; // 08:00
  const SHIFT_END = 20; // 20:00
  const SHIFT_HOURS = SHIFT_END - SHIFT_START; // 12 hours
  // 2/2 schedule: ~15.25 working days per month on average (365/4*2/12)
  const WORKING_DAYS_PER_MONTH = 15.25;

  // ===== EXCHANGE RATE =====
  let EUR_TO_UAH = 0;
  let rateLoaded = false;

  async function fetchExchangeRate() {
    try {
      // NBU (National Bank of Ukraine) — free, no API key
      const res = await fetch(
        "https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=EUR&json",
      );
      const data = await res.json();
      EUR_TO_UAH = data[0].rate;
      rateLoaded = true;
      console.log("NBU EUR/UAH rate:", EUR_TO_UAH);
    } catch (e1) {
      console.warn("NBU API failed, trying fallback...", e1);
      try {
        // Fallback: frankfurter.app
        const res = await fetch(
          "https://api.frankfurter.app/latest?from=EUR&to=UAH",
        );
        const data = await res.json();
        EUR_TO_UAH = data.rates.UAH;
        rateLoaded = true;
        console.log("Frankfurter EUR/UAH rate:", EUR_TO_UAH);
      } catch (e2) {
        console.warn("Frankfurter API also failed, using fallback", e2);
        EUR_TO_UAH = 44.5;
        rateLoaded = true;
      }
    }
    updateRateUI();
  }

  function updateRateUI() {
    const rateStatus = document.getElementById("rateStatus");
    if (rateStatus) {
      rateStatus.textContent = "Курс НБУ: 1€ = ₴" + EUR_TO_UAH.toFixed(2);
      rateStatus.classList.remove("loading");
    }
    if (inputCurrency === "EUR") {
      rateDisplayEl.textContent = "1€ = ₴" + EUR_TO_UAH.toFixed(2);
      updateConvertPreview();
    }
  }

  fetchExchangeRate();

  // ===== STATE =====
  let monthlySalary = 0;
  let monthlySalaryUAH = 0;
  let monthlySalaryEUR = 0;
  let perSecondRate = 0;
  let dailyEarnings = 0;
  let timerInterval = null;
  let lastMilestone = 0;
  let prevAmount = "";
  let inputCurrency = "UAH"; // "UAH" or "EUR"

  // ===== MILESTONE THRESHOLDS =====
  const milestones = [
    10, 25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500,
    10000,
  ];

  // ===== PARTICLES BACKGROUND =====
  function createParticles() {
    for (let i = 0; i < 20; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      const size = Math.random() * 4 + 2;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.left = Math.random() * 100 + "%";
      p.style.animationDuration = Math.random() * 15 + 10 + "s";
      p.style.animationDelay = Math.random() * 10 + "s";
      particles.appendChild(p);
    }
  }
  createParticles();

  // ===== CURRENCY TOGGLE =====
  btnUAH.addEventListener("click", () => {
    inputCurrency = "UAH";
    btnUAH.classList.add("active");
    btnEUR.classList.remove("active");
    inputCurrencyIcon.textContent = "₴";
    salaryInput.placeholder = "Наприклад: 30000";
    convertHint.classList.add("hidden");
    updateConvertPreview();
  });

  btnEUR.addEventListener("click", () => {
    inputCurrency = "EUR";
    btnEUR.classList.add("active");
    btnUAH.classList.remove("active");
    inputCurrencyIcon.textContent = "€";
    salaryInput.placeholder = "Наприклад: 700";
    convertHint.classList.remove("hidden");
    rateDisplayEl.textContent = rateLoaded
      ? "1€ = ₴" + EUR_TO_UAH.toFixed(2)
      : "завантаження курсу...";
    updateConvertPreview();
  });

  function updateConvertPreview() {
    const val = parseFloat(salaryInput.value);
    if (inputCurrency === "EUR" && val > 0) {
      convertedPreview.textContent =
        "₴" + formatNumber(Math.round(val * EUR_TO_UAH));
      convertHint.classList.remove("hidden");
    } else {
      convertHint.classList.add("hidden");
    }
  }

  // ===== INPUT HANDLING =====
  salaryInput.addEventListener("input", () => {
    const val = parseFloat(salaryInput.value);
    startBtn.disabled = !(val > 0);
    updateConvertPreview();
  });

  // ===== START =====
  startBtn.addEventListener("click", () => {
    const inputVal = parseFloat(salaryInput.value);
    if (inputVal <= 0) return;

    if (inputCurrency === "EUR") {
      monthlySalaryEUR = inputVal;
      monthlySalaryUAH = inputVal * EUR_TO_UAH;
    } else {
      monthlySalaryUAH = inputVal;
      monthlySalaryEUR = inputVal / EUR_TO_UAH;
    }
    monthlySalary = monthlySalaryUAH;

    dailyEarnings = monthlySalaryUAH / WORKING_DAYS_PER_MONTH;
    const dailyEarningsEUR = monthlySalaryEUR / WORKING_DAYS_PER_MONTH;
    const hourlyEarnings = dailyEarnings / SHIFT_HOURS;
    const hourlyEarningsEUR = dailyEarningsEUR / SHIFT_HOURS;
    const minuteEarnings = hourlyEarnings / 60;
    const minuteEarningsEUR = hourlyEarningsEUR / 60;
    perSecondRate = minuteEarnings / 60;
    const perSecondRateEUR = minuteEarningsEUR / 60;

    // Set stat cards — show both currencies
    dailyRate.innerHTML =
      "₴" +
      dailyEarnings.toFixed(0) +
      "<br><small class='stat-eur'>€" +
      dailyEarningsEUR.toFixed(0) +
      "</small>";
    hourlyRate.innerHTML =
      "₴" +
      hourlyEarnings.toFixed(2) +
      "<br><small class='stat-eur'>€" +
      hourlyEarningsEUR.toFixed(2) +
      "</small>";
    minuteRate.innerHTML =
      "₴" +
      minuteEarnings.toFixed(2) +
      "<br><small class='stat-eur'>€" +
      minuteEarningsEUR.toFixed(2) +
      "</small>";
    monthlyDisplay.innerHTML =
      "₴" +
      formatNumber(Math.round(monthlySalaryUAH)) +
      "<br><small class='stat-eur'>€" +
      formatNumber(Math.round(monthlySalaryEUR)) +
      "</small>";
    perSecond.textContent = "+₴" + perSecondRate.toFixed(4) + " / сек";

    // Show secondary EUR display
    earningsSecondary.classList.remove("hidden");

    // Switch panels
    setupPanel.classList.add("hidden");
    counterPanel.classList.remove("hidden");

    lastMilestone = 0;

    // Start updating
    updateCounter();
    timerInterval = setInterval(updateCounter, 100);
  });

  // 2/2 schedule is used ONLY for calculating daily rate from monthly salary
  // (WORKING_DAYS_PER_MONTH = 15.25), NOT for determining if today is a day off.
  // The counter works every day during shift hours.

  // ===== UPDATE COUNTER =====
  function updateCounter() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const ms = now.getMilliseconds();

    // Current time display
    const timeStr = pad(hours) + ":" + pad(minutes) + ":" + pad(seconds);
    currentTime.textContent = timeStr;

    const inShift = hours >= SHIFT_START && hours < SHIFT_END;
    const isActiveNow = inShift;

    // Update status
    const dot = statusIndicator.querySelector(".status-dot");
    const statusText = statusIndicator.querySelector(".status-text");

    if (!inShift) {
      dot.className = "status-dot resting";
      statusText.textContent =
        hours < SHIFT_START ? "Зміна ще не почалась" : "Зміна закінчилась 🎉";
      earningsDisplay.classList.add("not-working");
    } else {
      dot.className = "status-dot working";
      statusText.textContent = "Ви зараз працюєте 💪";
      earningsDisplay.classList.remove("not-working");
    }

    // Calculate earned amount
    let earned = 0;
    if (inShift) {
      // Seconds since shift start
      const shiftStartMs = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        SHIFT_START,
        0,
        0,
      ).getTime();
      const elapsedSec = (now.getTime() - shiftStartMs) / 1000;
      earned = elapsedSec * perSecondRate;
    } else if (hours >= SHIFT_END) {
      // Shift ended, show full day earnings
      earned = dailyEarnings;
    }
    // Before shift start: earned = 0

    // Format amount
    const earnedStr = formatMoney(earned);
    if (earnedStr !== prevAmount) {
      amountValue.classList.add("tick");
      setTimeout(() => amountValue.classList.remove("tick"), 150);
      prevAmount = earnedStr;

      // Occasionally drop a coin
      if (isActiveNow && Math.random() < 0.3) {
        dropCoin();
      }
    }
    amountValue.textContent = earnedStr;

    // Update EUR secondary display
    const earnedEUR = earned / EUR_TO_UAH;
    amountValueEur.textContent = formatMoney(earnedEUR);

    // Progress bar
    let progress = 0;
    if (inShift) {
      const totalShiftSec = SHIFT_HOURS * 3600;
      const shiftStartMs = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        SHIFT_START,
        0,
        0,
      ).getTime();
      const elapsedSec = (now.getTime() - shiftStartMs) / 1000;
      progress = Math.min(100, (elapsedSec / totalShiftSec) * 100);
    } else if (hours >= SHIFT_END) {
      progress = 100;
    }
    progressBar.style.width = progress.toFixed(1) + "%";
    progressText.textContent = progress.toFixed(1) + "%";

    // Check milestones
    if (isActiveNow) {
      checkMilestones(earned);
    }
  }

  // ===== MILESTONES =====
  function checkMilestones(earned) {
    for (const m of milestones) {
      if (earned >= m && lastMilestone < m) {
        lastMilestone = m;
        showMilestone(m);
        spawnCoinShower();
        break;
      }
    }
  }

  function showMilestone(amount) {
    const amountEUR = (amount / EUR_TO_UAH).toFixed(2);
    milestoneText.innerHTML =
      "Ви заробили ₴" +
      formatNumber(amount) +
      "!<br><span class='milestone-eur'>(€" +
      amountEUR +
      ")</span> 🔥";
    milestonePopup.classList.remove("hidden");

    // Confetti
    const container = document.getElementById("confettiContainer");
    container.innerHTML = "";
    const colors = [
      "#00ff88",
      "#ffd700",
      "#ff4466",
      "#8844ff",
      "#00bbff",
      "#ff8800",
    ];
    for (let i = 0; i < 30; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti-piece";
      piece.style.background =
        colors[Math.floor(Math.random() * colors.length)];
      piece.style.left = "50%";
      piece.style.top = "50%";
      piece.style.setProperty("--tx", (Math.random() - 0.5) * 300 + "px");
      piece.style.setProperty("--ty", (Math.random() - 0.5) * 300 + "px");
      piece.style.animationDelay = Math.random() * 0.3 + "s";
      container.appendChild(piece);
    }

    setTimeout(() => {
      milestonePopup.classList.add("hidden");
    }, 2500);
  }

  // ===== FALLING COINS =====
  function dropCoin() {
    const coin = document.createElement("div");
    coin.className = "falling-coin";
    coin.textContent = ["💰", "🪙", "💵", "💲"][Math.floor(Math.random() * 4)];
    coin.style.left = Math.random() * 100 + "%";
    coin.style.animationDuration = Math.random() * 2 + 2 + "s";
    coinContainer.appendChild(coin);
    setTimeout(() => coin.remove(), 4500);
  }

  function spawnCoinShower() {
    for (let i = 0; i < 15; i++) {
      setTimeout(() => dropCoin(), i * 100);
    }
  }

  // ===== RESET =====
  resetBtn.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    counterPanel.classList.add("hidden");
    setupPanel.classList.remove("hidden");
    setupPanel.style.animation = "none";
    // Force reflow
    setupPanel.offsetHeight;
    setupPanel.style.animation = "";
    lastMilestone = 0;
    prevAmount = "";
  });

  // ===== UTILS =====
  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function formatMoney(n) {
    if (n >= 1000) {
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    }
    return n.toFixed(2);
  }

  function formatNumber(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
})();
