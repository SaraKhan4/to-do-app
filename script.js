document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskInput = document.getElementById('task-input');
    const dueDateInput = document.getElementById('due-date-input');
    const addBtn = document.getElementById('add-btn');
    const taskList = document.getElementById('task-list');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const emptyState = document.getElementById('empty-state');
    const inputError = document.getElementById('input-error');

    // State
    let todos = [];
    let currentFilter = 'all';

    // Initialization
    loadFromLocalStorage();
    renderTodos();

    // Event Listeners
    addBtn.addEventListener('click', addTodo);

    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTodo();
        inputError.classList.add('hidden'); // Clear error on typing
        taskInput.classList.remove('error');
    });

    taskInput.addEventListener('input', () => {
        if (inputError) inputError.classList.add('hidden');
        taskInput.classList.remove('error');
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Set filter and render
            currentFilter = btn.dataset.filter;
            renderTodos();
        });
    });

    clearCompletedBtn.addEventListener('click', clearCompleted);

    themeToggle.addEventListener('click', toggleTheme);

    // Functions
    function addTodo() {
        const text = taskInput.value.trim();
        const dueDate = dueDateInput.value;

        if (text === '') {
            taskInput.classList.add('error');
            inputError.textContent = 'Please enter a task name.';
            inputError.classList.remove('hidden');
            // Remove shake class after animation to allow re-triggering
            setTimeout(() => taskInput.classList.remove('error'), 500);
            return;
        }

        // Additional date validation (optional)
        // if (dueDate && new Date(dueDate) < new Date().setHours(0,0,0,0)) {
        //    alert('Due date cannot be in the past!'); 
        //    return; 
        // }

        const newTodo = {
            id: Date.now(),
            text: text,
            dueDate: dueDate,
            completed: false
        };

        todos.unshift(newTodo); // Add to top
        saveToLocalStorage();
        renderTodos();

        // Reset inputs
        taskInput.value = '';
        dueDateInput.value = '';
        inputError.classList.add('hidden'); // Ensure error is hidden
        taskInput.focus();
    }

    function toggleTodo(id) {
        todos = todos.map(todo =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo
        );
        saveToLocalStorage();
        renderTodos();
    }

    function deleteTodo(id) {
        todos = todos.filter(todo => todo.id !== id);
        saveToLocalStorage();
        renderTodos();
    }

    function clearCompleted() {
        todos = todos.filter(todo => !todo.completed);
        saveToLocalStorage();
        renderTodos();
    }

    function renderTodos() {
        // Clear list
        taskList.innerHTML = '';

        // Filter valid todos
        let filteredTodos = todos;
        if (currentFilter === 'pending') {
            filteredTodos = todos.filter(todo => !todo.completed);
        } else if (currentFilter === 'completed') {
            filteredTodos = todos.filter(todo => todo.completed);
        }

        // Update Count
        const activeCount = todos.filter(t => !t.completed).length;
        const countText = document.getElementById('task-count');
        if (countText) {
            countText.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;
        }

        // Show/Hide Empty State
        if (filteredTodos.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }

        // Generate HTML
        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `task-item ${todo.completed ? 'completed' : ''}`;

            // Format nice date if present
            let dateHtml = '';
            if (todo.dueDate) {
                dateHtml = `<div class="task-date">Due: ${todo.dueDate}</div>`;
            }

            li.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${todo.completed ? 'checked' : ''}>
                <div class="task-content">
                    <span class="task-text">${escapeHtml(todo.text)}</span>
                    ${dateHtml}
                </div>
                <button class="edit-btn" aria-label="Edit task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="delete-btn" aria-label="Delete task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            `;

            // Add event listeners to dynamic elements
            const checkbox = li.querySelector('.task-checkbox');
            checkbox.addEventListener('change', () => toggleTodo(todo.id));

            const editBtn = li.querySelector('.edit-btn');
            editBtn.addEventListener('click', () => startEditing(todo.id, li, todo.text));

            const deleteBtn = li.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

            taskList.appendChild(li);
        });
    }

    function startEditing(id, liElement, currentText) {
        // Prevent re-triggering if already editing
        if (liElement.classList.contains('editing')) return;
        liElement.classList.add('editing');

        const contentDiv = liElement.querySelector('.task-content');
        const originalContent = contentDiv.innerHTML; // Checkpoint to revert if needed

        // Create input element
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentText;
        input.className = 'edit-input';

        // Replace span with input
        contentDiv.innerHTML = '';
        contentDiv.appendChild(input);

        input.focus();

        // Save handlers
        function save() {
            const newText = input.value.trim();
            if (newText) {
                todos = todos.map(t => t.id === id ? { ...t, text: newText } : t);
                saveToLocalStorage();
                renderTodos();
            } else {
                // If empty, revert or delete? Let's revert for safety
                renderTodos();
            }
        }

        input.addEventListener('blur', save);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                input.removeEventListener('blur', save); // Prevent double save
                save();
            }
        });
    }

    function saveToLocalStorage() {
        localStorage.setItem('todos', JSON.stringify(todos));
    }

    function loadFromLocalStorage() {
        // Load Todos
        const storedTodos = localStorage.getItem('todos');
        if (storedTodos) {
            todos = JSON.parse(storedTodos);
        }

        // Load Theme
        const storedTheme = localStorage.getItem('theme');
        if (storedTheme) {
            document.documentElement.setAttribute('data-theme', storedTheme);
        } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
