
import { useState } from 'react';
import type { Training } from '../types/training';

type CalendarProps = {
    trainings: Training[];
    currentDate: Date;
    onMonthChange: (offset: number) => void;
    onGoToToday: () => void;
};

function Calendar({
    trainings,
    currentDate,
    onMonthChange,
    onGoToToday,
}: CalendarProps) {
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const changeMonth = (offset: number) => {
        onMonthChange(offset);
        setSelectedDate(null);
    };

    const formatDate = (day: number) => {
        const mm = String(month + 1).padStart(2, '0');
        const dd = String(day).padStart(2, '0');

        return `${year}-${mm}-${dd}`;
    };

    const selectedTrainings = trainings.filter(
        (training) => training.date === selectedDate
    );

    return (
        <section>
            <h2>トレーニングカレンダー</h2>

            <div className="calendar-header">
                <strong>{year}年{month + 1}月</strong>

                <div className="calendar-nav">
                    <button
                        type="button"
                        onClick={() => changeMonth(-1)}
                        aria-label="前月"
                    >
                        ‹
                    </button>

                    <button
                        type="button"
                        className="today-button"
                        onClick={() => {
                            onGoToToday();
                            setSelectedDate(null);
                        }}
                    >
                        今月
                    </button>

                    <button
                        type="button"
                        onClick={() => changeMonth(1)}
                        aria-label="翌月"
                    >
                        ›
                    </button>
                </div>
            </div>

            <div className="calendar">
                {['日', '月', '火', '水', '木', '金', '土'].map((day, index) => (
                    <div key={index}>{day}</div>
                ))}

                {Array.from({ length: firstDay }, (_, index) => (
                    <div key={`empty-${index}`} />
                ))}

                {Array.from({ length: daysInMonth }, (_, index) => {
                    const day = index + 1;
                    const date = formatDate(day);

                    const hasTraining = trainings.some(
                        (training) => training.date === date
                    );

                    return (
                        <button
                            key={date}
                            className={[
                                hasTraining ? 'has-training' : '',
                                selectedDate === date ? 'is-selected' : '',
                                date === new Date().toLocaleDateString('sv-SE')
                                    ? 'is-today'
                                    : '',
                            ].filter(Boolean).join(' ')}
                            onClick={() => setSelectedDate(date)}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>

            {selectedDate && (
                <div>
                    <h3>{selectedDate}の記録</h3>

                    {selectedTrainings.length === 0 ? (
                        <p>記録はありません</p>
                    ) : (
                        <ul>
                            {selectedTrainings.map((training) => (
                                <li key={training.id}>
                                    {training.type}：
                                    {training.duration}分 /
                                    {training.calories}kcal
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </section>
    );
}

export default Calendar;
