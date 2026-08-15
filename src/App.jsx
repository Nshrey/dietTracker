import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const initialDiet = {
  earlyMorning: {
    water: false,
    chia: false,
  },

  meal1: {
    pomegranate: false,
    anjir: false,
    almonds: false,
    kishmish: false,
    makhana: false,
  },

  breakfast: {
    eggWhites: false,
    carb: "",
    cucumber: false,
    carrot: false,
    tomato: false,
  },

  meal3: {
    drink: "",
  },

  meal4: {
    chilla: false,
    protein: "",
    salad: false,
    eggs: false,
  },

  preWorkout: {
    apple: false,
    orange: false,
    papaya: false,
    watermelon: false,
    kiwi: false,
  },

  postWorkout: {
    proteinShake: false,
  },

  dinner: {
    carb: "",
    eggBhurji: false,
    curd: false,
    sabji: "",
    salad: false,
  },
};

/* =========================================================
   DATE HELPERS
========================================================= */

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function changeDate(dateString, amount) {
  const date = parseLocalDate(dateString);

  date.setDate(date.getDate() + amount);

  return getLocalDateString(date);
}

function cloneInitialDiet() {
  return JSON.parse(JSON.stringify(initialDiet));
}

/* =========================================================
   STORAGE HELPERS
========================================================= */

function getSavedDiet(dateString) {
  const saved = localStorage.getItem(`diet-${dateString}`);

  if (!saved) {
    return null;
  }

  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

function hasAnyDietData(diet) {
  if (!diet) {
    return false;
  }

  return (
    diet.earlyMorning.water ||
    diet.earlyMorning.chia ||
    diet.meal1.pomegranate ||
    diet.meal1.anjir ||
    diet.meal1.almonds ||
    diet.meal1.kishmish ||
    diet.meal1.makhana ||
    diet.breakfast.eggWhites ||
    Boolean(diet.breakfast.carb) ||
    diet.breakfast.cucumber ||
    diet.breakfast.carrot ||
    diet.breakfast.tomato ||
    Boolean(diet.meal3.drink) ||
    diet.meal4.chilla ||
    Boolean(diet.meal4.protein) ||
    diet.meal4.salad ||
    diet.meal4.eggs ||
    diet.preWorkout.apple ||
    diet.preWorkout.orange ||
    diet.preWorkout.papaya ||
    diet.preWorkout.watermelon ||
    diet.preWorkout.kiwi ||
    diet.postWorkout.proteinShake ||
    Boolean(diet.dinner.carb) ||
    diet.dinner.eggBhurji ||
    diet.dinner.curd ||
    Boolean(diet.dinner.sabji) ||
    diet.dinner.salad
  );
}

/* =========================================================
   PROGRESS HELPERS
========================================================= */

function getMealStatus(diet) {
  return {
    earlyMorning: diet.earlyMorning.water && diet.earlyMorning.chia,

    meal1:
      diet.meal1.pomegranate &&
      diet.meal1.anjir &&
      diet.meal1.almonds &&
      diet.meal1.kishmish &&
      diet.meal1.makhana,

    breakfast:
      diet.breakfast.eggWhites &&
      Boolean(diet.breakfast.carb) &&
      diet.breakfast.cucumber &&
      diet.breakfast.carrot &&
      diet.breakfast.tomato,

    meal3: Boolean(diet.meal3.drink),

    meal4:
      diet.meal4.chilla &&
      Boolean(diet.meal4.protein) &&
      diet.meal4.salad &&
      diet.meal4.eggs,

    preWorkout:
      diet.preWorkout.apple &&
      diet.preWorkout.orange &&
      diet.preWorkout.papaya &&
      diet.preWorkout.watermelon &&
      diet.preWorkout.kiwi,

    postWorkout: diet.postWorkout.proteinShake,

    dinner:
      Boolean(diet.dinner.carb) &&
      diet.dinner.eggBhurji &&
      diet.dinner.curd &&
      Boolean(diet.dinner.sabji) &&
      diet.dinner.salad,
  };
}

function getProgressFromDiet(diet) {
  const status = getMealStatus(diet);

  const completed = Object.values(status).filter(Boolean).length;
  const total = Object.keys(status).length;

  return Math.round((completed / total) * 100);
}

/* =========================================================
   STATISTICS
========================================================= */

function calculateCurrentStreak(today) {
  let streak = 0;
  let date = today;

  const todayDiet = getSavedDiet(today);

  if (!todayDiet || getProgressFromDiet(todayDiet) < 100) {
    date = changeDate(today, -1);
  }

  while (true) {
    const savedDiet = getSavedDiet(date);

    if (!savedDiet) {
      break;
    }

    if (getProgressFromDiet(savedDiet) !== 100) {
      break;
    }

    streak += 1;
    date = changeDate(date, -1);
  }

  return streak;
}

function calculatePerfectDays() {
  let count = 0;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (!key?.startsWith("diet-")) {
      continue;
    }

    try {
      const diet = JSON.parse(localStorage.getItem(key));

      if (hasAnyDietData(diet) && getProgressFromDiet(diet) === 100) {
        count++;
      }
    } catch {
      // Ignore invalid stored data
    }
  }

  return count;
}

function calculateWeeklyAverage(today) {
  const currentDate = parseLocalDate(today);

  const day = currentDate.getDay();
  const distanceFromMonday = day === 0 ? 6 : day - 1;

  const monday = new Date(currentDate);

  monday.setDate(currentDate.getDate() - distanceFromMonday);

  let totalProgress = 0;
  let daysCounted = 0;

  const date = new Date(monday);

  while (date <= currentDate) {
    const dateString = getLocalDateString(date);

    const savedDiet = getSavedDiet(dateString);

    if (savedDiet && hasAnyDietData(savedDiet)) {
      totalProgress += getProgressFromDiet(savedDiet);
      daysCounted++;
    }

    date.setDate(date.getDate() + 1);
  }

  if (daysCounted === 0) {
    return 0;
  }

  return Math.round(totalProgress / daysCounted);
}

/* =========================================================
   MONTHLY CALENDAR
========================================================= */

function getMonthDays(dateString) {
  const selected = parseLocalDate(dateString);

  const year = selected.getFullYear();
  const month = selected.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const days = [];

  const firstWeekDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  for (let i = 0; i < firstWeekDay; i++) {
    days.push(null);
  }

  for (let day = 1; day <= lastDay.getDate(); day++) {
    const date = new Date(year, month, day);

    days.push({
      day,
      dateString: getLocalDateString(date),
    });
  }

  return days;
}

function getCalendarStatus(dateString) {
  const diet = getSavedDiet(dateString);

  if (!diet || !hasAnyDietData(diet)) {
    return {
      progress: 0,
      status: "empty",
    };
  }

  const progress = getProgressFromDiet(diet);

  if (progress === 100) {
    return {
      progress,
      status: "perfect",
    };
  }

  if (progress >= 50) {
    return {
      progress,
      status: "partial",
    };
  }

  return {
    progress,
    status: "low",
  };
}

/* =========================================================
   APP
========================================================= */

function App() {
  const today = getLocalDateString();

  const [selectedDate, setSelectedDate] = useState(today);

  const [calendarOpen, setCalendarOpen] = useState(false);

  const [diet, setDiet] = useState(() => {
    return getSavedDiet(today) || cloneInitialDiet();
  });

  const [statsVersion, setStatsVersion] = useState(0);

  const loadingDateRef = useRef(false);

  /* ---------------- LOAD DATE ---------------- */

  useEffect(() => {
    loadingDateRef.current = true;

    const saved = getSavedDiet(selectedDate);

    setDiet(saved || cloneInitialDiet());
  }, [selectedDate]);

  /* ---------------- SAVE DATE ---------------- */

  useEffect(() => {
    if (loadingDateRef.current) {
      loadingDateRef.current = false;
      return;
    }

    if (hasAnyDietData(diet)) {
      localStorage.setItem(`diet-${selectedDate}`, JSON.stringify(diet));
    } else {
      localStorage.removeItem(`diet-${selectedDate}`);
    }

    setStatsVersion((version) => version + 1);
  }, [diet, selectedDate]);

  /* ---------------- ACTIONS ---------------- */

  const toggle = (meal, item) => {
    setDiet((prev) => ({
      ...prev,

      [meal]: {
        ...prev[meal],
        [item]: !prev[meal][item],
      },
    }));
  };

  const selectOption = (meal, item, value) => {
    setDiet((prev) => ({
      ...prev,

      [meal]: {
        ...prev[meal],
        [item]: value,
      },
    }));
  };

  /* ---------------- STATUS ---------------- */

  const mealStatus = useMemo(() => {
    return getMealStatus(diet);
  }, [diet]);

  const completedMeals = Object.values(mealStatus).filter(Boolean).length;

  const totalMeals = Object.keys(mealStatus).length;

  const progress = Math.round((completedMeals / totalMeals) * 100);

  /* ---------------- STATS ---------------- */

  const stats = useMemo(() => {
    return {
      streak: calculateCurrentStreak(today),

      weekly: calculateWeeklyAverage(today),

      perfectDays: calculatePerfectDays(),
    };
  }, [today, statsVersion]);

  /* ---------------- DATE NAVIGATION ---------------- */

  const goPreviousDay = () => {
    setSelectedDate((date) => changeDate(date, -1));
  };

  const goNextDay = () => {
    if (selectedDate >= today) {
      return;
    }

    setSelectedDate((date) => changeDate(date, 1));
  };

  const goToday = () => {
    setSelectedDate(today);
  };

  /* ---------------- RESET ---------------- */

  const resetSelectedDay = () => {
    localStorage.removeItem(`diet-${selectedDate}`);

    setDiet(cloneInitialDiet());

    setStatsVersion((version) => version + 1);
  };

  /* ---------------- FORMATTED DATE ---------------- */

  const formattedDate = parseLocalDate(selectedDate).toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );

  const isToday = selectedDate === today;

  /* ---------------- CALENDAR ---------------- */

  const calendarDays = useMemo(
    () => getMonthDays(selectedDate),
    [selectedDate, statsVersion],
  );

  const selectedMonthName = parseLocalDate(selectedDate).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    },
  );

  return (
    <div className="app">
      {/* HEADER */}

      <header className="header">
        <div>
          <p className="eyebrow">DAILY CHECK-IN</p>

          <h1>Diet Tracker</h1>

          <p className="date">{formattedDate}</p>
        </div>

        <div className="progress-circle">
          <span>{progress}%</span>
        </div>
      </header>

      {/* DATE NAVIGATION */}

      <section className="date-navigation">
        <button className="date-nav-button" onClick={goPreviousDay}>
          ← Previous
        </button>

        <div className="date-nav-center">
          <strong>{isToday ? "Today" : formattedDate}</strong>

          {!isToday && (
            <button className="today-button" onClick={goToday}>
              Back to today
            </button>
          )}
        </div>

        <button
          className="date-nav-button"
          onClick={goNextDay}
          disabled={isToday}
        >
          Next →
        </button>
      </section>

      {/* PROGRESS */}

      <section className="progress-section">
        <div className="progress-info">
          <span>{isToday ? "Today's progress" : "Daily progress"}</span>

          <strong>
            {completedMeals} / {totalMeals} completed
          </strong>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      </section>

      {/* STATS */}

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">🔥</span>

          <div>
            <p>Current Streak</p>

            <strong>
              {stats.streak} {stats.streak === 1 ? "day" : "days"}
            </strong>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon">📅</span>

          <div>
            <p>This Week</p>

            <strong>{stats.weekly}%</strong>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon">🏆</span>

          <div>
            <p>Perfect Days</p>

            <strong>{stats.perfectDays}</strong>
          </div>
        </div>
      </section>

      {/* CALENDAR */}

      <section className="calendar-section">
        <button
          type="button"
          className="calendar-toggle"
          onClick={() => setCalendarOpen((prev) => !prev)}
        >
          <div>
            <p className="calendar-eyebrow">MONTHLY OVERVIEW</p>

            <h2>{selectedMonthName}</h2>
          </div>

          <span
            className={`calendar-toggle-icon ${calendarOpen ? "open" : ""}`}
          >
            ▼
          </span>
        </button>

        {calendarOpen && (
          <div className="calendar-body">
            <div className="calendar-legend">
              <span>
                <i className="legend-dot perfect-dot" />
                Perfect
              </span>

              <span>
                <i className="legend-dot partial-dot" />
                50%+
              </span>

              <span>
                <i className="legend-dot low-dot" />
                Below 50%
              </span>
            </div>

            <div className="calendar-weekdays">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>

            <div className="calendar-grid">
              {calendarDays.map((day, index) => {
                if (!day) {
                  return (
                    <div key={`empty-${index}`} className="calendar-empty" />
                  );
                }

                const info = getCalendarStatus(day.dateString);

                const isSelected = day.dateString === selectedDate;

                const isCalendarToday = day.dateString === today;

                const isFuture = day.dateString > today;

                return (
                  <button
                    key={day.dateString}
                    type="button"
                    className={`
                        calendar-day
                        ${info.status}
                        ${isSelected ? "selected-day" : ""}
                        ${isCalendarToday ? "today-day" : ""}
                      `}
                    disabled={isFuture}
                    onClick={() => setSelectedDate(day.dateString)}
                  >
                    <span className="calendar-day-number">{day.day}</span>

                    {!isFuture && (
                      <span className="calendar-percentage">
                        {info.status === "empty" ? "—" : `${info.progress}%`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* MEALS */}

      <div className="meal-grid">
        <MealCard
          title="Early Morning"
          subtitle="Start the day"
          complete={mealStatus.earlyMorning}
        >
          <CheckItem
            checked={diet.earlyMorning.water}
            onChange={() => toggle("earlyMorning", "water")}
            label="1 glass water"
          />

          <CheckItem
            checked={diet.earlyMorning.chia}
            onChange={() => toggle("earlyMorning", "chia")}
            label="2 scoops chia seeds"
          />
        </MealCard>

        <MealCard
          title="Meal 1"
          subtitle="Fruits & dry fruits"
          complete={mealStatus.meal1}
        >
          <CheckItem
            checked={diet.meal1.pomegranate}
            onChange={() => toggle("meal1", "pomegranate")}
            label="1 pomegranate"
          />

          <CheckItem
            checked={diet.meal1.anjir}
            onChange={() => toggle("meal1", "anjir")}
            label="2 anjir"
          />

          <CheckItem
            checked={diet.meal1.almonds}
            onChange={() => toggle("meal1", "almonds")}
            label="5 almonds"
          />

          <CheckItem
            checked={diet.meal1.kishmish}
            onChange={() => toggle("meal1", "kishmish")}
            label="10 kishmish"
          />

          <CheckItem
            checked={diet.meal1.makhana}
            onChange={() => toggle("meal1", "makhana")}
            label="20 makhana"
          />
        </MealCard>

        <MealCard
          title="Breakfast"
          subtitle="Meal 2"
          complete={mealStatus.breakfast}
        >
          <CheckItem
            checked={diet.breakfast.eggWhites}
            onChange={() => toggle("breakfast", "eggWhites")}
            label="2 egg whites"
          />

          <OptionGroup
            label="Choose one"
            value={diet.breakfast.carb}
            options={[
              ["idli", "4 Idli"],
              ["dosa", "Plain Dosa"],
            ]}
            onChange={(value) => selectOption("breakfast", "carb", value)}
          />

          <p className="section-label">Salad</p>

          <CheckItem
            checked={diet.breakfast.cucumber}
            onChange={() => toggle("breakfast", "cucumber")}
            label="Cucumber"
          />

          <CheckItem
            checked={diet.breakfast.carrot}
            onChange={() => toggle("breakfast", "carrot")}
            label="Carrot"
          />

          <CheckItem
            checked={diet.breakfast.tomato}
            onChange={() => toggle("breakfast", "tomato")}
            label="Tomato"
          />
        </MealCard>

        <MealCard
          title="Meal 3"
          subtitle="Hydration"
          complete={mealStatus.meal3}
        >
          <OptionGroup
            label="Choose one"
            value={diet.meal3.drink}
            options={[
              ["coconut", "Coconut Water"],
              ["mausambi", "Mausambi Juice"],
              ["orange", "Orange Juice"],
            ]}
            onChange={(value) => selectOption("meal3", "drink", value)}
          />
        </MealCard>

        <MealCard
          title="Meal 4"
          subtitle="Main meal"
          complete={mealStatus.meal4}
        >
          <CheckItem
            checked={diet.meal4.chilla}
            onChange={() => toggle("meal4", "chilla")}
            label="3 Moong Dal Chilla"
          />

          <OptionGroup
            label="Choose sabji / protein"
            value={diet.meal4.protein}
            options={[
              ["paneer", "Paneer"],
              ["soya", "Soya"],
              ["chole", "Chole"],
            ]}
            onChange={(value) => selectOption("meal4", "protein", value)}
          />

          <CheckItem
            checked={diet.meal4.salad}
            onChange={() => toggle("meal4", "salad")}
            label="Salad"
          />

          <CheckItem
            checked={diet.meal4.eggs}
            onChange={() => toggle("meal4", "eggs")}
            label="2 eggs"
          />
        </MealCard>

        <MealCard
          title="Pre Workout"
          subtitle="Mixed fruits"
          complete={mealStatus.preWorkout}
        >
          <CheckItem
            checked={diet.preWorkout.apple}
            onChange={() => toggle("preWorkout", "apple")}
            label="Apple"
          />

          <CheckItem
            checked={diet.preWorkout.orange}
            onChange={() => toggle("preWorkout", "orange")}
            label="Orange"
          />

          <CheckItem
            checked={diet.preWorkout.papaya}
            onChange={() => toggle("preWorkout", "papaya")}
            label="Papaya"
          />

          <CheckItem
            checked={diet.preWorkout.watermelon}
            onChange={() => toggle("preWorkout", "watermelon")}
            label="Watermelon"
          />

          <CheckItem
            checked={diet.preWorkout.kiwi}
            onChange={() => toggle("preWorkout", "kiwi")}
            label="Kiwi"
          />
        </MealCard>

        <MealCard
          title="Post Workout"
          subtitle="Recovery"
          complete={mealStatus.postWorkout}
        >
          <CheckItem
            checked={diet.postWorkout.proteinShake}
            onChange={() => toggle("postWorkout", "proteinShake")}
            label="2 scoops protein shake"
          />
        </MealCard>

        <MealCard
          title="Dinner"
          subtitle="Final meal"
          complete={mealStatus.dinner}
        >
          <OptionGroup
            label="Choose one"
            value={diet.dinner.carb}
            options={[
              ["rice", "100g Rice"],
              ["roti", "2 Roti"],
            ]}
            onChange={(value) => selectOption("dinner", "carb", value)}
          />

          <CheckItem
            checked={diet.dinner.eggBhurji}
            onChange={() => toggle("dinner", "eggBhurji")}
            label="2 egg white bhurji"
          />

          <CheckItem
            checked={diet.dinner.curd}
            onChange={() => toggle("dinner", "curd")}
            label="200g curd"
          />

          <OptionGroup
            label="Choose sabji"
            value={diet.dinner.sabji}
            options={[
              ["soya", "Soya"],
              ["rajma", "Rajma"],
              ["chole", "Chole"],
              ["mixVeg", "Mixed Veg"],
            ]}
            onChange={(value) => selectOption("dinner", "sabji", value)}
          />

          <CheckItem
            checked={diet.dinner.salad}
            onChange={() => toggle("dinner", "salad")}
            label="Mixed salad"
          />
        </MealCard>
      </div>

      <button className="reset-button" onClick={resetSelectedDay}>
        Reset {isToday ? "Today's" : "This Day's"} Checklist
      </button>
    </div>
  );
}

/* =========================================================
   COMPONENTS
========================================================= */

function MealCard({ title, subtitle, complete, children }) {
  return (
    <section className={`meal-card ${complete ? "complete" : ""}`}>
      <div className="meal-header">
        <div>
          <p className="meal-subtitle">{subtitle}</p>

          <h2>{title}</h2>
        </div>

        <span className="status">{complete ? "✓ Done" : "Pending"}</span>
      </div>

      <div className="meal-content">{children}</div>
    </section>
  );
}

function CheckItem({ checked, onChange, label }) {
  return (
    <label className={`check-item ${checked ? "checked" : ""}`}>
      <input type="checkbox" checked={checked} onChange={onChange} />

      <span className="custom-checkbox">{checked && "✓"}</span>

      <span>{label}</span>
    </label>
  );
}

function OptionGroup({ label, options, value, onChange }) {
  return (
    <div className="option-group">
      <p className="section-label">{label}</p>

      <div className="option-container">
        {options.map(([optionValue, text]) => (
          <button
            type="button"
            key={optionValue}
            className={`option-button ${
              value === optionValue ? "selected" : ""
            }`}
            onClick={() => onChange(optionValue)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default App;
