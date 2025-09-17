import { GoogleGenAI, Type } from "@google/genai";
import { Employee, ShiftData, RawShiftSchedule } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const transformToShiftData = (schedule: RawShiftSchedule[]): ShiftData => {
    const shiftData: ShiftData = {};
    for (const employeeSchedule of schedule) {
        shiftData[employeeSchedule.employeeId] = {};
        for (const shift of employeeSchedule.shifts) {
            shiftData[employeeSchedule.employeeId][shift.day] = shift.shift;
        }
    }
    return shiftData;
};

export const generateShifts = async (
  employees: Employee[],
  year: number,
  month: number,
  currentShiftData: ShiftData
): Promise<ShiftData> => {
  if (employees.length === 0) {
    return {};
  }

  const startDate = new Date(year, month, 16);
  const endDate = new Date(year, month + 1, 15);
  
  const startYear = startDate.getFullYear();
  const startMonth = startDate.getMonth() + 1;
  const startDay = startDate.getDate();

  const endYear = endDate.getFullYear();
  const endMonth = endDate.getMonth() + 1;
  const endDay = endDate.getDate();

  const desiredOffRequests: { name: string; employeeId: string; day: number }[] = [];
  if (currentShiftData) {
    for (const employee of employees) {
      const employeeShifts = currentShiftData[employee.employeeId];
      if (employeeShifts) {
        for (const day in employeeShifts) {
          if (employeeShifts[day] === '希') {
            desiredOffRequests.push({ name: employee.name, employeeId: employee.employeeId, day: parseInt(day, 10) });
          }
        }
      }
    }
  }

  const prompt = `
    あなたはシフト作成のアシスタントです。以下の従業員リストと店舗の営業情報に基づいて、${startYear}年${startMonth}月${startDay}日から${endYear}年${endMonth}月${endDay}日までのシフト表を生成してください。

    店舗情報:
    - 営業時間: 10:00 - 21:00
    - 従業員の勤務可能時間: 9:00 - 22:00 (開店準備・閉店作業のため)

    従業員リスト:
    ${JSON.stringify(employees.map(e => ({ name: e.name, employeeId: e.employeeId, isPartTime: e.isPartTime })), null, 2)}

    シフト作成の条件:
    1.  シフトの種類は「早」(早番)、「遅」(遅番)、「休」(休日)、「有給」(有給休暇)とします。「夜勤」は存在しません。
    2.  「早」は主に開店準備を含む前半の時間帯(9:00~)をカバーし、「遅」は主に閉店作業を含む後半の時間帯(~22:00)をカバーします。
    3.  従業員(isPartTime: false)のシフトは、「早」「遅」「休」「有給」のいずれかです。
    4.  アルバイト(isPartTime: true)は、従業員よりも勤務日数が少なくなるように考慮してください。
    5.  各従業員の休みが連続しすぎないように、また勤務が連続しすぎないようにバランスよく配置してください。
    6.  土日祝日は最低限の人数で回せるようにしてください。
    7.  結果は必ず指定されたJSON形式で出力してください。
    8.  JSONのshifts配列内のdayには、暦通りの日付（例: 16, 17, ..., 31, 1, 2, ..., 15）を使用してください。
    ${desiredOffRequests.length > 0 ? `9. 以下の希望休（「希」）は確定です。この日には他のシフトを割り当てないでください:\n${JSON.stringify(desiredOffRequests.map(r => ({name: r.name, day: r.day})), null, 2)}` : ''}
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
        schedule: {
            type: Type.ARRAY,
            description: "月全体のシフトスケジュール",
            items: {
                type: Type.OBJECT,
                description: "一人の従業員の月間シフト",
                properties: {
                    employeeId: {
                        type: Type.STRING,
                        description: "従業員ID"
                    },
                    shifts: {
                        type: Type.ARRAY,
                        description: "その月のシフトのリスト",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                day: {
                                    type: Type.INTEGER,
                                    description: "日付 (暦通り)"
                                },
                                shift: {
                                    type: Type.STRING,
                                    description: "シフトの種類 (例: 早, 遅, 休)"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
  };

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
        },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText);

    if (parsedJson.schedule) {
        const generatedData = transformToShiftData(parsedJson.schedule as RawShiftSchedule[]);
        // Merge "希" shifts back in to ensure they are preserved
        desiredOffRequests.forEach(req => {
            if (!generatedData[req.employeeId]) {
                generatedData[req.employeeId] = {};
            }
            generatedData[req.employeeId][req.day] = '希';
        });
        return generatedData;
    } else {
        throw new Error("Invalid response format from API");
    }

  } catch (error) {
    console.error("Error generating shifts:", error);
    throw new Error("シフトの生成に失敗しました。しばらくしてから再度お試しください。");
  }
};