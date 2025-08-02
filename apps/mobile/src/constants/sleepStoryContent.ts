// Sleep Story Narrative Content
// Compassionate, encouraging messaging for each chapter

export interface StoryChapter {
  chapterNumber: number;
  title: string;
  subtitle: string;
  encouragingMessage: string;
  insights: {
    positive: string[];
    reframe: string[];
    growth: string[];
  };
}

export const SLEEP_STORY_CHAPTERS: Record<string, StoryChapter> = {
  hero: {
    chapterNumber: 1,
    title: 'Your Sleep Story Begins',
    subtitle: 'Every great story starts with a single night of better rest',
    encouragingMessage:
      "Your sleep journey is uniquely yours - and you're doing better than you think. Every person who's mastered great sleep started exactly where you are now.",
    insights: {
      positive: [
        "You're building something beautiful, one night at a time",
        'Small, consistent steps create lasting transformation',
        'Your commitment to better sleep shows incredible self-care',
      ],
      reframe: [
        "Progress isn't always linear - and that's perfectly normal",
        'Every night of rest is an investment in your future self',
        "You're not fixing a problem - you're developing a superpower",
      ],
      growth: [
        'The person who sleeps well naturally is already within you',
        "Your future self is already thanking you for today's efforts",
        'Growth happens in the spaces between one good night and the next',
      ],
    },
  },

  river: {
    chapterNumber: 2,
    title: 'The River of Rest',
    subtitle:
      'Like a river carving through stone, your consistent efforts are shaping better sleep',
    encouragingMessage:
      "Notice how your river is flowing stronger each week? That's your dedication working. Even rivers have rapids - rough nights teach us what we need.",
    insights: {
      positive: [
        'Your sleep quality is trending upward over time',
        "Consistency is your superpower - you're showing up for yourself",
        'Each night builds upon the foundation of the last',
      ],
      reframe: [
        'Even rivers have rapids - rough nights are part of the journey',
        'Your worst nights often come before your biggest breakthroughs',
        'Every challenging night is data helping you sleep better tomorrow',
      ],
      growth: [
        "Rivers don't rush - they flow with patient persistence",
        'Your sleep patterns are finding their natural rhythm',
        'Trust the process - transformation happens gradually, then suddenly',
      ],
    },
  },

  landscape: {
    chapterNumber: 3,
    title: 'Your Sleep Landscape',
    subtitle:
      'Every mountain was once a stone. Every great sleeper started with difficult nights',
    encouragingMessage:
      "Your peaks are getting higher, your valleys gentler. You're becoming the person you want to be. Valleys aren't failures - they're rest stops before your next summit.",
    insights: {
      positive: [
        'Your good sleep days are becoming more frequent',
        'The intensity of your best sleep is improving',
        "You're building resilience through every challenge",
      ],
      reframe: [
        "Valleys aren't failures - they're rest stops before your next summit",
        'The deepest valleys often hold the most beautiful discoveries',
        'Mountains need valleys to be mountains. You need rest to be strong',
      ],
      growth: [
        'Every peak you reach becomes your new baseline',
        'Your landscape is becoming more stable and predictable',
        "You're learning to navigate both peaks and valleys with grace",
      ],
    },
  },

  fortress: {
    chapterNumber: 4,
    title: 'Building Your Sleep Fortress',
    subtitle:
      "Rome wasn't built in a day, and neither is perfect sleep. But look at your progress!",
    encouragingMessage:
      "Each habit is a brick. Each good night is mortar. You're building something that will last a lifetime. Consistency beats perfection every time.",
    insights: {
      positive: [
        'Your sleep habits are becoming stronger and more automatic',
        "The foundation you're building gets more solid each week",
        'Your commitment to routine is paying off in better rest',
      ],
      reframe: [
        'Small foundations support the strongest buildings',
        'Every habit practiced is progress, even if imperfect',
        'Building takes time - be patient with your construction',
      ],
      growth: [
        "Your future self is already thanking you for today's efforts",
        'Strong habits create the freedom to rest deeply',
        "You're not just improving sleep - you're mastering self-care",
      ],
    },
  },

  signature: {
    chapterNumber: 5,
    title: 'Your Unique Sleep Signature',
    subtitle:
      'Your sleep pattern is as unique as your fingerprint - and just as valuable',
    encouragingMessage:
      "This beautiful pattern shows your personal rhythm. Honor it. Work with it. It's perfectly you. Your natural rhythm is not broken - it's distinctive.",
    insights: {
      positive: [
        'Your personal sleep rhythm is becoming clearer',
        "You're learning to work with your natural patterns",
        'Your unique timing is a strength, not a limitation',
      ],
      reframe: [
        "Your natural rhythm is not broken - it's distinctive",
        'Understanding your pattern is the first step to mastering it',
        "You're not trying to be perfect - you're becoming authentic",
      ],
      growth: [
        'Honoring your rhythm leads to deeper, more restorative sleep',
        'Self-knowledge is the foundation of lasting change',
        'Your signature is becoming more refined and intentional',
      ],
    },
  },

  rhythm: {
    chapterNumber: 6,
    title: 'The Rhythm of Renewal',
    subtitle:
      'Like ocean waves, your sleep cycles are finding their natural rhythm',
    encouragingMessage:
      "Can you feel it? Your body is learning. Your patterns are stabilizing. Trust the process. Your body knows how to heal - you're just learning to listen.",
    insights: {
      positive: [
        'Your sleep cycles are becoming more consistent',
        "Your body's natural wisdom is emerging",
        "The rhythm you're creating supports deep restoration",
      ],
      reframe: [
        "Your body knows how to heal - you're just learning to listen",
        "Rhythms take time to establish, but once they do, they're powerful",
        'Every great symphony starts with finding the right tempo',
      ],
      growth: [
        'Trust is building between your conscious and unconscious mind',
        'Your internal clock is becoming more reliable',
        "You're developing a sustainable relationship with rest",
      ],
    },
  },

  garden: {
    chapterNumber: 7,
    title: 'Your Sleep Garden Blooms',
    subtitle:
      "Gardens don't grow overnight, but with patience and care, they become magnificent",
    encouragingMessage:
      "Look how far you've come! From seeds of intention to flowers of transformation. You're blooming. Some days you plant seeds, some days you water, some days you bloom.",
    insights: {
      positive: [
        'Your sleep improvements are flowering into life improvements',
        "The growth you've cultivated is becoming self-sustaining",
        'Your patience and care are yielding beautiful results',
      ],
      reframe: [
        'Some days you plant seeds, some days you water, some days you bloom',
        'Every gardener has seasons - be patient with your growth',
        'The most beautiful gardens are tended with love, not perfection',
      ],
      growth: [
        'Your garden is becoming a source of daily renewal',
        "What you've grown will continue to flourish",
        "You're not just sleeping better - you're living better",
      ],
    },
  },

  future: {
    chapterNumber: 8,
    title: 'Your Path Forward',
    subtitle:
      "You're not just improving your sleep - you're becoming the person who sleeps well",
    encouragingMessage:
      "Tomorrow is another opportunity to honor your commitment to yourself. You're not just improving your sleep - you're becoming the person who sleeps well naturally.",
    insights: {
      positive: [
        'You have all the tools you need for continued success',
        'Your transformation is becoming part of your identity',
        "The foundation you've built will support lifelong rest",
      ],
      reframe: [
        'Every day is a new opportunity to practice self-care',
        'Maintenance is just as important as initial progress',
        "You're not managing a problem - you're living a solution",
      ],
      growth: [
        "The person who sleeps well naturally is who you're becoming",
        'Your journey continues to deepen and refine',
        "What you've learned will serve you for a lifetime",
      ],
    },
  },
};

// Helper function to get encouraging messages based on sleep data
export const getContextualEncouragement = (
  sleepScore: number,
  streak: number,
  improvement: number
): string => {
  if (sleepScore >= 8) {
    return "You're in your flow state - this is what mastery looks like";
  } else if (sleepScore >= 6.5) {
    return "Beautiful progress - you're building something sustainable";
  } else if (improvement > 0) {
    return "Every step forward matters - you're moving in the right direction";
  } else if (streak >= 3) {
    return 'Your consistency is your superpower - keep showing up for yourself';
  } else {
    return "Remember, every master was once a beginner - you're exactly where you need to be";
  }
};

// Motivational insights for different scenarios
export const MOTIVATIONAL_INSIGHTS = {
  struggling: [
    "Growth isn't always visible on the surface - roots grow deep before we see the tree",
    "Every person who's mastered sleep had nights like this one",
    "You're not behind - you're exactly where your journey needs you to be",
  ],
  improving: [
    'Can you feel the momentum building? This is how transformation begins',
    "Your body is learning to trust the rhythm you're creating",
    'Each good night makes the next one more likely',
  ],
  consistent: [
    'Your consistency is creating compound returns in rest',
    "You've built something beautiful - now you get to live in it",
    'This is what self-mastery looks like in practice',
  ],
};
