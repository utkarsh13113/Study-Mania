/**
 * STUDY MANIA — ANALYTICS & PRODUCTIVITY CALCULATIONS ENGINE
 * Deterministic, transparent mathematical calculations without fabricated numbers or AI dependencies.
 */

window.Calculations = {
  /**
   * Calculates current streak, longest streak, and successful days.
   * @param {Array} sessions - Array of study session objects
   * @param {string} requirement - 'any_session' | 'min_duration' | 'daily_goal'
   * @param {number} minMinutes - Minimum minutes required if requirement === 'min_duration'
   * @param {number} dailyGoalMinutes - Goal minutes required if requirement === 'daily_goal'
   */
  calculateStreak(sessions = [], requirement = 'any_session', minMinutes = 15, dailyGoalMinutes = 120) {
    if (!sessions || sessions.length === 0) {
      return { currentStreak: 0, longestStreak: 0, successfulDays: new Set(), totalSuccessfulDays: 0 };
    }

    // 1. Group total duration (in seconds) by local date string YYYY-MM-DD
    const dayTotals = new Map();
    sessions.forEach((s) => {
      if (!s.started_at) return;
      const date = new Date(s.started_at);
      if (isNaN(date.getTime())) return;
      const dateKey = this.getDateKey(date);
      const current = dayTotals.get(dateKey) || 0;
      dayTotals.set(dateKey, current + (s.duration_seconds || 0));
    });

    // 2. Identify qualifying successful days based on user streak requirement
    const minRequiredSeconds =
      requirement === 'daily_goal' ? (dailyGoalMinutes || 120) * 60 :
      requirement === 'min_duration' ? (minMinutes || 15) * 60 :
      60; // 'any_session': at least 1 minute

    const successfulDays = new Set();
    dayTotals.forEach((seconds, dateKey) => {
      if (seconds >= minRequiredSeconds) {
        successfulDays.add(dateKey);
      }
    });

    // 3. Compute Current Streak
    const today = new Date();
    const todayKey = this.getDateKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = this.getDateKey(yesterday);

    let currentStreak = 0;
    let checkDate = new Date(today);

    // If today is successful, count starting from today; otherwise start from yesterday
    if (successfulDays.has(todayKey)) {
      currentStreak = 1;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (successfulDays.has(yesterdayKey)) {
      currentStreak = 1;
      checkDate = new Date(yesterday);
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      currentStreak = 0;
    }

    if (currentStreak > 0) {
      while (true) {
        const key = this.getDateKey(checkDate);
        if (successfulDays.has(key)) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    // 4. Compute Longest Historical Streak
    const sortedDays = Array.from(successfulDays).sort();
    let longestStreak = 0;
    let tempStreak = 0;
    let prevDate = null;

    for (const dateKey of sortedDays) {
      const currentDate = new Date(dateKey + 'T00:00:00');
      if (prevDate) {
        const diffDays = Math.round((currentDate - prevDate) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      longestStreak = Math.max(longestStreak, tempStreak);
      prevDate = currentDate;
    }

    return {
      currentStreak,
      longestStreak,
      successfulDays,
      totalSuccessfulDays: successfulDays.size
    };
  },

  /**
   * Helper to format Date to YYYY-MM-DD local
   */
  getDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  /**
   * Filters sessions within a date range [start, end]
   */
  getSessionsInRange(sessions = [], startDate, endDate) {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return sessions.filter((s) => {
      const t = new Date(s.started_at).getTime();
      return t >= start && t <= end;
    });
  },

  /**
   * Calculates total study seconds for today
   */
  getTodayStudySeconds(sessions = []) {
    const todayKey = this.getDateKey(new Date());
    return sessions.reduce((acc, s) => {
      if (!s.started_at) return acc;
      const key = this.getDateKey(new Date(s.started_at));
      return key === todayKey ? acc + (s.duration_seconds || 0) : acc;
    }, 0);
  },

  /**
   * Calculates subject breakdown for charts and analytics
   */
  calculateSubjectBreakdown(sessions = [], subjects = []) {
    const subjectMap = new Map();
    subjects.forEach((sub) => {
      subjectMap.set(sub.id, {
        id: sub.id,
        name: sub.name,
        color: sub.color || '#3b82f6',
        totalSeconds: 0,
        sessionCount: 0
      });
    });

    // Catch-all for uncategorized/deleted subjects
    const uncatKey = '__uncategorized__';
    subjectMap.set(uncatKey, {
      id: uncatKey,
      name: 'General',
      color: '#64748b',
      totalSeconds: 0,
      sessionCount: 0
    });

    let totalAllSeconds = 0;
    sessions.forEach((s) => {
      const dur = s.duration_seconds || 0;
      totalAllSeconds += dur;
      const key = s.subject_id && subjectMap.has(s.subject_id) ? s.subject_id : uncatKey;
      const item = subjectMap.get(key);
      item.totalSeconds += dur;
      item.sessionCount += 1;
    });

    const results = [];
    subjectMap.forEach((val) => {
      if (val.totalSeconds > 0) {
        results.push({
          ...val,
          percentage: totalAllSeconds > 0 ? Math.round((val.totalSeconds / totalAllSeconds) * 100) : 0
        });
      }
    });

    return results.sort((a, b) => b.totalSeconds - a.totalSeconds);
  },

  /**
   * Calculates transparent productivity score (0 - 100)
   * Formula:
   *  - Goal completion (35%)
   *  - Task completion (25%)
   *  - Consistency (20% - active days out of last 7)
   *  - Average rating (20% - avg rating / 5)
   */
  calculateProductivityScore(sessions = [], tasks = [], dailyGoalMinutes = 120) {
    if (sessions.length === 0 && tasks.length === 0) {
      return { totalScore: 0, breakdown: { goalScore: 0, taskScore: 0, consistencyScore: 0, ratingScore: 0 } };
    }

    // 1. Goal Completion (35% weight)
    const todaySeconds = this.getTodayStudySeconds(sessions);
    const goalSeconds = (dailyGoalMinutes || 120) * 60;
    const goalRatio = Math.min(1, todaySeconds / (goalSeconds || 1));
    const goalScore = Math.round(goalRatio * 35);

    // 2. Task Completion (25% weight)
    let taskScore = 0;
    if (tasks.length > 0) {
      const completed = tasks.filter((t) => t.completed).length;
      taskScore = Math.round((completed / tasks.length) * 25);
    } else {
      taskScore = 15; // default neutral if no tasks entered
    }

    // 3. Consistency (20% weight - days studied in past 7 days)
    const last7DaysKeys = new Set();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7DaysKeys.add(this.getDateKey(d));
    }
    const activeDaysInPast7 = new Set();
    sessions.forEach((s) => {
      if (s.started_at) {
        const key = this.getDateKey(new Date(s.started_at));
        if (last7DaysKeys.has(key) && (s.duration_seconds || 0) >= 300) {
          activeDaysInPast7.add(key);
        }
      }
    });
    const consistencyScore = Math.round((activeDaysInPast7.size / 7) * 20);

    // 4. Session Ratings (20% weight)
    const ratedSessions = sessions.filter((s) => s.productivity_rating && s.productivity_rating >= 1);
    let ratingScore = 0;
    if (ratedSessions.length > 0) {
      const sumRatings = ratedSessions.reduce((acc, s) => acc + s.productivity_rating, 0);
      const avgRating = sumRatings / ratedSessions.length;
      ratingScore = Math.round((avgRating / 5) * 20);
    } else {
      ratingScore = 12; // neutral default
    }

    const totalScore = Math.min(100, goalScore + taskScore + consistencyScore + ratingScore);

    return {
      totalScore,
      breakdown: {
        goalScore,
        taskScore,
        consistencyScore,
        ratingScore
      }
    };
  },

  /**
   * Compares study time for This Week vs Last Week
   */
  calculateWeekComparison(sessions = []) {
    const now = new Date();
    const currentWeekStart = new Date(now);
    currentWeekStart.setDate(now.getDate() - 7);

    const prevWeekStart = new Date(currentWeekStart);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);

    let thisWeekSeconds = 0;
    let lastWeekSeconds = 0;

    sessions.forEach((s) => {
      if (!s.started_at) return;
      const t = new Date(s.started_at).getTime();
      const dur = s.duration_seconds || 0;
      if (t >= currentWeekStart.getTime()) {
        thisWeekSeconds += dur;
      } else if (t >= prevWeekStart.getTime() && t < currentWeekStart.getTime()) {
        lastWeekSeconds += dur;
      }
    });

    let percentChange = 0;
    if (lastWeekSeconds > 0) {
      percentChange = Math.round(((thisWeekSeconds - lastWeekSeconds) / lastWeekSeconds) * 100);
    } else if (thisWeekSeconds > 0) {
      percentChange = 100;
    }

    return {
      thisWeekSeconds,
      lastWeekSeconds,
      percentChange,
      isIncrease: percentChange >= 0
    };
  },

  /**
   * Calculates study milestone progress
   */
  calculateMilestones(totalSeconds = 0) {
    const milestones = [
      { hours: 10, targetSeconds: 10 * 3600, label: 'Novice Scholar (10h)' },
      { hours: 25, targetSeconds: 25 * 3600, label: 'Dedicated Student (25h)' },
      { hours: 50, targetSeconds: 50 * 3600, label: 'Knowledge Seeker (50h)' },
      { hours: 100, targetSeconds: 100 * 3600, label: 'Century Master (100h)' },
      { hours: 250, targetSeconds: 250 * 3600, label: 'Academic Sage (250h)' },
      { hours: 500, targetSeconds: 500 * 3600, label: 'Study Grandmaster (500h)' }
    ];

    return milestones.map((m) => {
      const unlocked = totalSeconds >= m.targetSeconds;
      const progress = Math.min(100, Math.round((totalSeconds / m.targetSeconds) * 100));
      return {
        ...m,
        unlocked,
        progress
      };
    });
  }
};
