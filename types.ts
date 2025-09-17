export interface Employee {
  id: string;
  name: string;
  employeeId: string;
  isPartTime: boolean;
}

export interface ShiftData {
  [employeeId: string]: {
    [day: number]: string; // day is 1-31, value is shift type string e.g., '早番'
  };
}

export interface RawShiftSchedule {
    employeeId: string;
    shifts: {
        day: number;
        shift: string;
    }[];
}

export interface DayEvent {
  [dateKey: string]: string[]; // e.g., '2024-7-16': ['おもちゃ', 'ゲーム']
}
