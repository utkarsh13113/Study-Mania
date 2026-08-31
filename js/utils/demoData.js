/**
 * STUDY MANIA — DYNAMIC DEMO DATA GENERATOR
 * Generates realistic student productivity data relative to the CURRENT DATE.
 * Strictly assigns every record to the current authenticated user's ID.
 */

window.DemoDataGenerator = {
  generate(userId) {
    if (!userId) throw new Error('User ID is required to generate user-owned demo data.');

    const now = new Date();

    // Helper for relative timestamps
    const daysAgo = (days, hours = 0, mins = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      d.setHours(d.getHours() - hours, d.getMinutes() - mins);
      return d.toISOString();
    };

    const daysAhead = (days, hours = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      d.setHours(d.getHours() + hours);
      return d.toISOString();
    };

    const formatDateOnly = (daysOffset) => {
      const d = new Date(now);
      d.setDate(d.getDate() + daysOffset);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    // 1. Subjects
    const subjects = [
      { name: 'Computer Science', color: '#10b981' },
      { name: 'Mathematics', color: '#3b82f6' },
      { name: 'Physics', color: '#8b5cf6' },
      { name: 'Chemistry', color: '#f59e0b' },
      { name: 'Biology', color: '#ec4899' }
    ];

    // 2. Profile Goals
    const profile = {
      name: 'Alex Chen',
      daily_goal_minutes: 180,
      weekly_goal_minutes: 1080,
      streak_requirement: 'any_session',
      streak_min_minutes: 20,
      onboarding_completed: true
    };

    // 3. User Settings
    const userSettings = {
      theme: 'dark',
      dashboard_layout: 'balanced',
      pomodoro_work_minutes: 25,
      pomodoro_short_break_minutes: 5,
      pomodoro_long_break_minutes: 15,
      pomodoro_cycles: 4,
      notifications_enabled: false
    };

    // Dynamic builder will resolve subject IDs once subjects are inserted in Supabase
    return {
      profile,
      userSettings,
      subjects,
      getTasks: (subjectIdMap) => [
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          title: 'Implement Dijkstra & A* Pathfinding in Python',
          priority: 1,
          notes: 'Review priority queue implementation and graph adjacency lists.',
          due_date: formatDateOnly(1),
          completed: false,
          completed_at: null
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Mathematics'],
          title: 'Calculus III: Multivariable Integration Problem Set',
          priority: 2,
          notes: 'Double integrals in polar coordinates, surface areas of revolution.',
          due_date: formatDateOnly(2),
          completed: false,
          completed_at: null
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Physics'],
          title: 'Electromagnetism Lab Report & Error Analysis',
          priority: 2,
          notes: 'Plot magnetic field vs current data and calculate standard deviation.',
          due_date: formatDateOnly(4),
          completed: false,
          completed_at: null
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Chemistry'],
          title: 'Organic Chemistry: Carbonyl Reaction Mechanisms',
          priority: 3,
          notes: 'Nucleophilic addition to aldehydes and ketones.',
          due_date: formatDateOnly(6),
          completed: false,
          completed_at: null
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          title: 'Read Operating Systems Chapter 5 (CPU Scheduling)',
          priority: 4,
          notes: 'Compare Round Robin vs Multi-level Feedback Queue.',
          due_date: formatDateOnly(-1),
          completed: true,
          completed_at: daysAgo(1, 2)
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Biology'],
          title: 'Genetics Quiz Preparation (Mendelian Inheritance)',
          priority: 3,
          notes: 'Practice Punnett squares and pedigree chart analysis.',
          due_date: formatDateOnly(-2),
          completed: true,
          completed_at: daysAgo(2, 4)
        }
      ],
      getCalendarEvents: (subjectIdMap) => [
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          title: 'Algorithms Midterm Exam',
          description: 'Lecture Hall 204. Topics: Graph Algorithms, Greedy & DP.',
          event_type: 'exam',
          start_time: daysAhead(3, 2),
          end_time: daysAhead(3, 4),
          all_day: false
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Mathematics'],
          title: 'Calculus Assignment 4 Submission',
          description: 'Submit PDF to LMS before 23:59.',
          event_type: 'deadline',
          start_time: daysAhead(2, 6),
          end_time: daysAhead(2, 6),
          all_day: false
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Physics'],
          title: 'Physics Peer Study Group',
          description: 'Science Library Room 3B - Maxwell Equations revision.',
          event_type: 'study_session',
          start_time: daysAhead(1, 1),
          end_time: daysAhead(1, 3),
          all_day: false
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Chemistry'],
          title: 'Department Seminar: Advances in Nanomaterials',
          description: 'Guest lecture by Dr. Vance.',
          event_type: 'event',
          start_time: daysAhead(5, 3),
          end_time: daysAhead(5, 5),
          all_day: false
        }
      ],
      getStudySessions: (subjectIdMap) => [
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          topic: 'Dynamic Programming & Memoization',
          goal: 'Solve 3 LeetCode Medium grid travel and knapsack problems',
          started_at: daysAgo(6, 4),
          ended_at: daysAgo(6, 2),
          duration_seconds: 7200,
          productivity_rating: 5,
          notes: 'Mastered 2D state transitions and space optimization.',
          timer_mode: 'pomodoro'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Mathematics'],
          topic: 'Vector Calculus & Stokes Theorem',
          goal: 'Work through textbook derivations and 5 practice questions',
          started_at: daysAgo(5, 5),
          ended_at: daysAgo(5, 3),
          duration_seconds: 7200,
          productivity_rating: 4,
          notes: 'Understood curl and surface normal orientation thoroughly.',
          timer_mode: 'stopwatch'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Physics'],
          topic: 'Wave Optics & Double Slit Interference',
          goal: 'Derive intensity equations and solve fringe spacing problems',
          started_at: daysAgo(4, 3),
          ended_at: daysAgo(4, 1, 30),
          duration_seconds: 5400,
          productivity_rating: 4,
          notes: 'Clear derivation of path difference formula: d * sin(theta).',
          timer_mode: 'pomodoro'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Chemistry'],
          topic: 'Thermodynamics: Gibbs Free Energy',
          goal: 'Calculate spontaneity and equilibrium constants',
          started_at: daysAgo(3, 4),
          ended_at: daysAgo(3, 2),
          duration_seconds: 7200,
          productivity_rating: 4,
          notes: 'Understood delta G = delta H - T*delta S relationships.',
          timer_mode: 'stopwatch'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          topic: 'Graph Algorithms & Shortest Paths',
          goal: 'Implement Dijkstra with binary heap and test edge cases',
          started_at: daysAgo(2, 5),
          ended_at: daysAgo(2, 3),
          duration_seconds: 7200,
          productivity_rating: 5,
          notes: 'Clean code achieved, all unit tests passed with O(E log V).',
          timer_mode: 'pomodoro'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Biology'],
          topic: 'CRISPR-Cas9 & Gene Editing',
          goal: 'Read research paper on guide RNA design',
          started_at: daysAgo(1, 3),
          ended_at: daysAgo(1, 1),
          duration_seconds: 7200,
          productivity_rating: 5,
          notes: 'Fascinating implications for targeted genetic therapies.',
          timer_mode: 'stopwatch'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Mathematics'],
          topic: 'Eigenvalues & Matrix Diagonalization',
          goal: 'Find characteristic polynomials and eigenvectors',
          started_at: daysAgo(0, 3),
          ended_at: daysAgo(0, 1),
          duration_seconds: 7200,
          productivity_rating: 5,
          notes: 'Solved all 3x3 symmetric matrix diagonalization exercises.',
          timer_mode: 'pomodoro'
        }
      ],
      getNotes: (subjectIdMap) => [
        {
          user_id: userId,
          subject_id: subjectIdMap['Computer Science'],
          title: 'Dynamic Programming Cheat Sheet',
          content: '1. Identify optimal substructure\n2. Define state variables (e.g., dp[i][w])\n3. Write recurrence relation\n4. Establish base cases\n5. Determine computation order (Top-Down with memo vs Bottom-Up table)'
        },
        {
          user_id: userId,
          subject_id: subjectIdMap['Mathematics'],
          title: 'Integral Calculus Key Substitutions',
          content: '• sqrt(a^2 - x^2) => x = a*sin(theta)\n• sqrt(a^2 + x^2) => x = a*tan(theta)\n• sqrt(x^2 - a^2) => x = a*sec(theta)\nIntegration by Parts: \int u dv = uv - \int v du'
        }
      ]
    };
  }
};
