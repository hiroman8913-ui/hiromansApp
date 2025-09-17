export const SHIFT_TYPES: { [key: string]: { color: string; bgColor: string; } } = {
  '早': { color: 'text-sky-800', bgColor: 'bg-sky-100' },
  '遅': { color: 'text-amber-800', bgColor: 'bg-amber-100' },
  '休': { color: 'text-gray-600', bgColor: 'bg-gray-100' },
  '有給': { color: 'text-green-800', bgColor: 'bg-green-100' },
  '希': { color: 'text-pink-800', bgColor: 'bg-pink-100' },
  'デフォルト': { color: 'text-gray-500', bgColor: 'bg-white' }, // Default for unknown shifts
};

export const EVENT_TYPES = ['おもちゃ', 'ゲーム', '会議', '備品'];

export const EVENT_STYLES: { [key: string]: string } = {
  'おもちゃ': 'bg-blue-100 text-blue-800',
  'ゲーム': 'bg-green-100 text-green-800',
  '会議': 'bg-yellow-100 text-yellow-800',
  '備品': 'bg-indigo-100 text-indigo-800',
};
