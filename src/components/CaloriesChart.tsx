import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

import type { Training } from '../types/training';

type CaloriesChartProps = {
    trainings: Training[];
    currentDate: Date;
};

function CaloriesChart({
    trainings,
    currentDate,
}: CaloriesChartProps) {

    // 表示中の年月
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // 表示中の月が何日まであるか取得
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // 日付ごとに消費カロリーを合計
    const dailyCalories = trainings.reduce<Record<string, number>>(
        (acc, training) => {
            acc[training.date] =
                (acc[training.date] ?? 0) + training.calories;

            return acc;
        },
        {}
    );

    // 1日〜月末までのデータを生成
    const chartData = Array.from(
        { length: daysInMonth },
        (_, index) => {
            const day = index + 1;

            const date = [
                year,
                String(month + 1).padStart(2, '0'),
                String(day).padStart(2, '0'),
            ].join('-');

            return {
                date: `${day}日`,
                calories: dailyCalories[date] ?? 0,
            };
        }
    );

    return (
        <section className="chart-section">
            <h2>日別消費カロリー</h2>

            {trainings.length === 0 ? (
                <p>この月の記録はまだありません</p>
            ) : (
                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                                dataKey="date"
                                interval={4}
                                tickLine={false}
                                axisLine={false}
                                tick={{ fontSize: 11 }}
                            />
                            <YAxis />
                            <Tooltip
                                formatter={(value) => [`${value} kcal`, '消費カロリー']}
                            />
                            <Bar
                                dataKey="calories"
                                fill="#b39ddb"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={32}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </section>
    );
}

export default CaloriesChart;