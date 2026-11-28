export const achievements = [
  { id: 'first-connection', name: 'First Connection', description: 'Connect your first audio device.', target: 1 },
  { id: 'sound-explorer', name: 'Sound Explorer', description: 'Try three equalizer profiles.', target: 3 },
  { id: 'on-the-move', name: 'On the Move', description: 'Receive a walking or running reminder while listening.', target: 1 },
  { id: 'battery-master', name: 'Battery Master', description: 'Get your first battery estimate.', target: 1 },
  { id: 'focus-master', name: 'Focus Master', description: 'Listen for 25 minutes in one uninterrupted Bluetooth playback session.', target: 25 },
  { id: 'mindful-listener', name: 'Mindful Listener', description: 'Choose your daily listening goal.', target: 1 },
  { id: 'sound-curator', name: 'Sound Curator', description: 'Save three custom sound profiles.', target: 3 },
  { id: 'midyo-veteran', name: 'Midyo Veteran', description: 'Record 10 hours of Bluetooth listening.', target: 600 },
  { id: 'first-hour', name: 'First Hour', description: 'Record one hour of Bluetooth listening.', target: 60 },
  { id: 'gear-collector', name: 'Gear Collector', description: 'Connect three different audio devices.', target: 3 },
  { id: 'return-listener', name: 'Return Listener', description: 'Record five device connections.', target: 5 },
  { id: 'weekly-rhythm', name: 'Weekly Rhythm', description: 'Log at least one minute on five days within a week.', target: 5 },
] as const;

export type AchievementId = typeof achievements[number]['id'];
