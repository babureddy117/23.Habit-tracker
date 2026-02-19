// Habit Tracker App - Main JavaScript

class HabitTracker {
    constructor() {
        this.habits = this.loadHabits();
        this.currentYear = new Date().getFullYear();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderHabits();
        this.applyTheme();
    }

    setupEventListeners() {
        document.getElementById('addHabitBtn').addEventListener('click', () => this.addHabit());
        document.getElementById('habitInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addHabit();
        });
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('cancelBtn').addEventListener('click', () => this.hideModal());
    }

    // Habit Management
    addHabit() {
        const input = document.getElementById('habitInput');
        const name = input.value.trim();

        if (!name) {
            this.showToast('Please enter a habit name');
            return;
        }

        const habit = {
            id: Date.now(),
            name: name,
            completions: {},
            createdAt: new Date().toISOString()
        };

        this.habits.push(habit);
        this.saveHabits();
        this.renderHabits();
        input.value = '';
        this.showToast('Habit added successfully! 🎉');
    }

    deleteHabit(id) {
        const habit = this.habits.find(h => h.id === id);
        this.showModal(
            `Are you sure you want to delete "${habit.name}"? This action cannot be undone.`,
            () => {
                this.habits = this.habits.filter(h => h.id !== id);
                this.saveHabits();
                this.renderHabits();
                this.showToast('Habit deleted');
            }
        );
    }

    editHabit(id) {
        const habit = this.habits.find(h => h.id === id);
        const card = document.querySelector(`[data-habit-id="${id}"]`);
        const titleSpan = card.querySelector('.habit-title');
        const titleInput = card.querySelector('.habit-title-input');

        titleSpan.classList.add('editing');
        titleInput.classList.add('editing');
        titleInput.value = habit.name;
        titleInput.focus();

        const saveEdit = () => {
            const newName = titleInput.value.trim();
            if (newName && newName !== habit.name) {
                habit.name = newName;
                this.saveHabits();
                this.renderHabits();
                this.showToast('Habit updated');
            } else {
                titleSpan.classList.remove('editing');
                titleInput.classList.remove('editing');
            }
        };

        titleInput.addEventListener('blur', saveEdit, { once: true });
        titleInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') saveEdit();
        }, { once: true });
    }

    completeHabit(id) {
        const habit = this.habits.find(h => h.id === id);
        const today = this.getDateString(new Date());

        if (habit.completions[today]) {
            this.showToast('Already completed today! ✓');
            return;
        }

        habit.completions[today] = true;
        this.saveHabits();
        this.renderHabits();
        this.showToast('Great job! Keep it up! 🔥');
    }

    // Rendering
    renderHabits() {
        const container = document.getElementById('habitsContainer');
        const emptyState = document.getElementById('emptyState');

        if (this.habits.length === 0) {
            container.innerHTML = '';
            emptyState.classList.add('show');
            return;
        }

        emptyState.classList.remove('show');
        container.innerHTML = this.habits.map(habit => this.createHabitCard(habit)).join('');
        this.attachHabitEventListeners();
        this.createTooltip();
    }

    createHabitCard(habit) {
        const stats = this.calculateStats(habit);
        const isCompletedToday = habit.completions[this.getDateString(new Date())];

        return `
            <div class="habit-card" data-habit-id="${habit.id}">
                <div class="habit-header">
                    <div class="habit-title-section">
                        <span class="habit-title">${habit.name}</span>
                        <input type="text" class="habit-title-input" maxlength="50">
                    </div>
                    <div class="habit-actions">
                        <button class="btn-small btn-complete" data-action="complete" ${isCompletedToday ? 'disabled' : ''}>
                            ${isCompletedToday ? '✓ Done' : '✓ Complete'}
                        </button>
                        <button class="btn-small btn-edit" data-action="edit">✏️</button>
                        <button class="btn-small btn-delete" data-action="delete">🗑️</button>
                    </div>
                </div>

                <div class="habit-stats">
                    <div class="stat-item">
                        <div class="stat-value">${stats.currentStreak}</div>
                        <div class="stat-label">Current Streak</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.longestStreak}</div>
                        <div class="stat-label">Longest Streak</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.totalDays}</div>
                        <div class="stat-label">Total Days</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${stats.completionRate}%</div>
                        <div class="stat-label">Completion Rate</div>
                    </div>
                </div>

                <div class="heatmap-container">
                    <div class="heatmap-header">
                        <div class="heatmap-title">📅 ${this.currentYear} Activity</div>
                        <div class="heatmap-legend">
                            <span>Less</span>
                            <div class="legend-item" style="background: var(--heatmap-0)"></div>
                            <div class="legend-item" style="background: var(--heatmap-1)"></div>
                            <div class="legend-item" style="background: var(--heatmap-2)"></div>
                            <div class="legend-item" style="background: var(--heatmap-3)"></div>
                            <div class="legend-item" style="background: var(--heatmap-4)"></div>
                            <span>More</span>
                        </div>
                    </div>
                    ${this.createHeatmap(habit)}
                </div>
            </div>
        `;
    }

    createHeatmap(habit) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const today = new Date();
        
        let monthLabelsHTML = months.map(month => `<div class="month-label">${month}</div>`).join('');
        
        let daysHTML = months.map((_, monthIndex) => {
            const daysInMonth = new Date(this.currentYear, monthIndex + 1, 0).getDate();
            const monthDays = [];

            for (let day = 1; day <= daysInMonth; day++) {
                const date = new Date(this.currentYear, monthIndex, day);
                const dateStr = this.getDateString(date);
                const isCompleted = habit.completions[dateStr];
                const isToday = dateStr === this.getDateString(today);
                const isFuture = date > today;

                let classes = 'day-cell';
                if (isCompleted) classes += ' level-4';
                if (isToday) classes += ' today';

                monthDays.push(`<div class="${classes}" data-date="${dateStr}" data-completed="${isCompleted ? 'true' : 'false'}" ${isFuture ? 'style="opacity: 0.3"' : ''}></div>`);
            }

            return `<div class="month-row">${monthDays.join('')}</div>`;
        }).join('');

        return `
            <div class="heatmap-grid">
                <div class="month-labels">${monthLabelsHTML}</div>
                <div class="days-grid">${daysHTML}</div>
            </div>
        `;
    }

    attachHabitEventListeners() {
        document.querySelectorAll('.habit-card').forEach(card => {
            const id = parseInt(card.dataset.habitId);
            
            card.querySelector('[data-action="complete"]')?.addEventListener('click', () => this.completeHabit(id));
            card.querySelector('[data-action="edit"]')?.addEventListener('click', () => this.editHabit(id));
            card.querySelector('[data-action="delete"]')?.addEventListener('click', () => this.deleteHabit(id));

            // Heatmap hover
            card.querySelectorAll('.day-cell').forEach(cell => {
                cell.addEventListener('mouseenter', (e) => this.showTooltipOnHover(e));
                cell.addEventListener('mouseleave', () => this.hideTooltip());
            });
        });
    }

    // Statistics
    calculateStats(habit) {
        const completionDates = Object.keys(habit.completions).sort();
        const totalDays = completionDates.length;
        
        // Current streak
        let currentStreak = 0;
        const today = new Date();
        let checkDate = new Date(today);
        
        while (true) {
            const dateStr = this.getDateString(checkDate);
            if (habit.completions[dateStr]) {
                currentStreak++;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }

        // Longest streak
        let longestStreak = 0;
        let tempStreak = 0;
        let prevDate = null;

        completionDates.forEach(dateStr => {
            const currentDate = new Date(dateStr);
            
            if (prevDate) {
                const diffDays = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));
                if (diffDays === 1) {
                    tempStreak++;
                } else {
                    longestStreak = Math.max(longestStreak, tempStreak);
                    tempStreak = 1;
                }
            } else {
                tempStreak = 1;
            }
            
            prevDate = currentDate;
        });
        longestStreak = Math.max(longestStreak, tempStreak);

        // Completion rate (days since creation)
        const createdDate = new Date(habit.createdAt);
        const daysSinceCreation = Math.floor((today - createdDate) / (1000 * 60 * 60 * 24)) + 1;
        const completionRate = daysSinceCreation > 0 ? Math.round((totalDays / daysSinceCreation) * 100) : 0;

        return {
            currentStreak,
            longestStreak,
            totalDays,
            completionRate: Math.min(completionRate, 100)
        };
    }

    // Tooltip
    createTooltip() {
        if (!document.getElementById('heatmapTooltip')) {
            const tooltip = document.createElement('div');
            tooltip.id = 'heatmapTooltip';
            tooltip.className = 'tooltip';
            document.body.appendChild(tooltip);
        }
    }

    showTooltipOnHover(e) {
        const tooltip = document.getElementById('heatmapTooltip');
        const date = e.target.dataset.date;
        const completed = e.target.dataset.completed === 'true';
        
        tooltip.textContent = `${date} - ${completed ? 'Completed ✓' : 'Not completed'}`;
        tooltip.classList.add('show');
        
        const rect = e.target.getBoundingClientRect();
        tooltip.style.left = `${rect.left + window.scrollX}px`;
        tooltip.style.top = `${rect.top + window.scrollY - 40}px`;
    }

    hideTooltip() {
        const tooltip = document.getElementById('heatmapTooltip');
        tooltip?.classList.remove('show');
    }

    // Theme
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const icon = document.querySelector('#themeToggle');
        icon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    applyTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        const icon = document.querySelector('#themeToggle');
        icon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }

    // Modal
    showModal(message, onConfirm) {
        const modal = document.getElementById('confirmModal');
        const messageEl = document.getElementById('modalMessage');
        const confirmBtn = document.getElementById('confirmBtn');

        messageEl.textContent = message;
        modal.classList.add('show');

        const handleConfirm = () => {
            onConfirm();
            this.hideModal();
            confirmBtn.removeEventListener('click', handleConfirm);
        };

        confirmBtn.addEventListener('click', handleConfirm);
    }

    hideModal() {
        document.getElementById('confirmModal').classList.remove('show');
    }

    // Toast
    showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Export
    exportData() {
        const dataStr = JSON.stringify(this.habits, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `habit-tracker-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        this.showToast('Data exported successfully! 📥');
    }

    // Storage
    saveHabits() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
    }

    loadHabits() {
        const saved = localStorage.getItem('habits');
        return saved ? JSON.parse(saved) : [];
    }

    // Utilities
    getDateString(date) {
        return date.toISOString().split('T')[0];
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    new HabitTracker();
});
