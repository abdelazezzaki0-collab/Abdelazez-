// ============================================
// إعدادات Supabase
// ============================================


// ⚠️ قم بتغيير هذه البيانات ببيانات مشروعك من Supabase ⚠️
const SUPABASE_URL = 'https://ubdvnoenpmzyxfnelvql.supabase.co';
const SUPABASE_KEY = 'sb_publishable_O6_nh2HyacTFusTaIhGdXA_cETxgPc6';

// تأكد من أن مكتبة Supabase محملة
let supabaseClient;

// ============================================
// عناصر DOM
// ============================================

// عناصر الشريط الجانبي
const listsContainer = document.getElementById('listsContainer');
const newListBtn = document.getElementById('newListBtn');
const newListForm = document.getElementById('newListForm');
const listNameInput = document.getElementById('listNameInput');
const saveListBtn = document.getElementById('saveListBtn');
const cancelListBtn = document.getElementById('cancelListBtn');

// عناصر المحتوى الرئيسي
const currentListTitle = document.getElementById('currentListTitle');
const currentListStats = document.getElementById('currentListStats');
const newTaskBtn = document.getElementById('newTaskBtn');
const newTaskForm = document.getElementById('newTaskForm');
const taskTextInput = document.getElementById('taskTextInput');
const saveTaskBtn = document.getElementById('saveTaskBtn');
const cancelTaskBtn = document.getElementById('cancelTaskBtn');
const tasksContainer = document.getElementById('tasksContainer');
const emptyState = document.getElementById('emptyState');
const emptyStateMessage = document.getElementById('emptyStateMessage');
const emptyStateBtn = document.getElementById('emptyStateBtn');
const tasksLoading = document.getElementById('tasksLoading');

// عناصر الإحصائيات
const totalTasksElement = document.getElementById('totalTasks');
const completedTasksElement = document.getElementById('completedTasks');
const pendingTasksElement = document.getElementById('pendingTasks');
const connectionStatus = document.getElementById('connectionStatus');

// عناصر النافذة المنبثقة
const confirmationModal = document.getElementById('confirmationModal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalConfirmBtn = document.getElementById('modalConfirmBtn');
const modalCancelBtn = document.getElementById('modalCancelBtn');

// ============================================
// حالة التطبيق
// ============================================

let lists = [];
let tasks = [];
let currentListId = null;
let isAddingList = false;
let isAddingTask = false;
let pendingAction = null;

// ============================================
// تهيئة التطبيق
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 تطبيق مهامي يبدأ التشغيل...');
    
    // تهيئة Supabase أولاً
    await initializeSupabase();
    
    // إعداد مستمعي الأحداث
    setupEventListeners();
    
    // تحميل القوائم
    await loadLists();
    
    // تحميل الإحصائيات
    await loadStats();
    
    console.log('✅ التطبيق جاهز للاستخدام');
});

// ============================================
// تهيئة Supabase
// ============================================

async function initializeSupabase() {
    try {
        console.log('🔧 تهيئة Supabase...');
        
        // تأكد من أن مكتبة Supabase محملة
        if (typeof window.supabase === 'undefined') {
            console.error('❌ مكتبة Supabase غير محملة!');
            showNotification('مكتبة Supabase غير محملة. الرجاء تحميل الصفحة مرة أخرى.', 'error');
            return;
        }
        
        // إنشاء عميل Supabase
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
            auth: { persistSession: false }
        });
        
        console.log('✅ Supabase مهيأ بنجاح');
        
        // اختبار الاتصال
        await testConnection();
        
    } catch (error) {
        console.error('❌ خطأ في تهيئة Supabase:', error);
        showNotification('فشل تهيئة قاعدة البيانات', 'error');
    }
}

// ============================================
// إعداد مستمعي الأحداث
// ============================================

function setupEventListeners() {
    // إدارة القوائم
    newListBtn.addEventListener('click', showListForm);
    saveListBtn.addEventListener('click', createList);
    cancelListBtn.addEventListener('click', hideListForm);
    listNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') createList();
    });
    
    // إدارة المهام
    newTaskBtn.addEventListener('click', showTaskForm);
    emptyStateBtn.addEventListener('click', showTaskForm);
    saveTaskBtn.addEventListener('click', createTask);
    cancelTaskBtn.addEventListener('click', hideTaskForm);
    taskTextInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') createTask();
    });
    
    // النافذة المنبثقة
    modalConfirmBtn.addEventListener('click', executePendingAction);
    modalCancelBtn.addEventListener('click', hideModal);
    
    // إغلاق النافذة عند النقر على الخلفية
    confirmationModal.addEventListener('click', (e) => {
        if (e.target === confirmationModal) hideModal();
    });
    
    // تحديث الإحصائيات عند تغيير حجم النافذة
    window.addEventListener('resize', updateUI);
}

// ============================================
// اتصال قاعدة البيانات
// ============================================

async function testConnection() {
    try {
        console.log('🔍 اختبار اتصال Supabase...');
        
        // ✅ تم التصحيح هنا: استخدام supabaseClient بدلاً من supabase
        const { data, error } = await supabaseClient
            .from('lists')
            .select('id')
            .limit(1);
        
        if (error) {
            console.error('❌ فشل الاتصال بقاعدة البيانات:', error);
            showNotification('فشل الاتصال بقاعدة البيانات', 'error');
            updateConnectionStatus(false);
        } else {
            console.log('✅ الاتصال بقاعدة البيانات ناجح');
            updateConnectionStatus(true);
        }
    } catch (error) {
        console.error('❌ خطأ في اختبار الاتصال:', error);
        updateConnectionStatus(false);
    }
}

function updateConnectionStatus(connected) {
    const statusElement = document.getElementById('connectionStatus');
    if (!statusElement) return;
    
    if (connected) {
        statusElement.innerHTML = '<i class="fas fa-circle connected"></i> متصل بقاعدة البيانات';
        statusElement.style.color = '#4cc9f0';
    } else {
        statusElement.innerHTML = '<i class="fas fa-circle disconnected"></i> فقدان الاتصال بقاعدة البيانات';
        statusElement.style.color = '#f72585';
    }
}

// ============================================
// عمليات CRUD للقوائم
// ============================================

// إنشاء: إنشاء قائمة جديدة
async function createList() {
    const name = listNameInput.value.trim();
    
    if (!name) {
        showNotification('الرجاء إدخال اسم القائمة', 'warning');
        listNameInput.focus();
        return;
    }
    
    if (name.length > 30) {
        showNotification('اسم القائمة يجب أن يكون 30 حرفاً أو أقل', 'warning');
        return;
    }
    
    try {
        saveListBtn.disabled = true;
        saveListBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإنشاء...';
        
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { data, error } = await supabaseClient
            .from('lists')
            .insert([{ name }])
            .select();
        
        if (error) {
            console.error('❌ خطأ في إنشاء القائمة:', error);
            throw error;
        }
        
        if (data && data.length > 0) {
            lists.push(data[0]);
            renderLists();
            selectList(data[0].id);
            hideListForm();
            showNotification('تم إنشاء القائمة بنجاح', 'success');
        }
    } catch (error) {
        console.error('❌ خطأ في createList:', error);
        showNotification('فشل إنشاء القائمة', 'error');
    } finally {
        saveListBtn.disabled = false;
        saveListBtn.innerHTML = '<i class="fas fa-check"></i> إضافة';
    }
}

// قراءة: تحميل جميع القوائم
async function loadLists() {
    try {
        console.log('📥 جاري تحميل القوائم...');
        
        // إظهار حالة التحميل
        listsContainer.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>جاري تحميل القوائم...</p>
            </div>
        `;
        
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { data, error } = await supabaseClient
            .from('lists')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('❌ خطأ في تحميل القوائم:', error);
            throw error;
        }
        
        console.log('✅ القوائم المحملة:', data);
        
        lists = data || [];
        renderLists();
        
        // اختيار أول قائمة إذا كانت متاحة
        if (lists.length > 0 && !currentListId) {
            selectList(lists[0].id);
        }
        
    } catch (error) {
        console.error('❌ خطأ في loadLists:', error);
        showNotification('فشل تحميل القوائم', 'error');
        
        // إظهار الحالة الفارغة
        listsContainer.innerHTML = `
            <div class="empty-state">
                <p>لم يتم العثور على قوائم. أنشئ قائمتك الأولى!</p>
            </div>
        `;
    }
}

// تحديث: تحديث اسم القائمة
async function updateList(id, newName) {
    try {
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { error } = await supabaseClient
            .from('lists')
            .update({ name: newName })
            .eq('id', id);
        
        if (error) throw error;
        
        const listIndex = lists.findIndex(list => list.id === id);
        if (listIndex !== -1) {
            lists[listIndex].name = newName;
            renderLists();
            showNotification('تم تحديث القائمة بنجاح', 'success');
        }
    } catch (error) {
        console.error('❌ خطأ في تحديث القائمة:', error);
        showNotification('فشل تحديث القائمة', 'error');
    }
}

// حذف: حذف قائمة
async function deleteList(id) {
    try {
        // أولاً حذف جميع المهام في القائمة
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { error: tasksError } = await supabaseClient
            .from('tasks')
            .delete()
            .eq('list_id', id);
        
        if (tasksError) {
            console.error('❌ خطأ في حذف المهام:', tasksError);
            throw tasksError;
        }
        
        // ثم حذف القائمة
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { error: listError } = await supabaseClient
            .from('lists')
            .delete()
            .eq('id', id);
        
        if (listError) {
            console.error('❌ خطأ في حذف القائمة:', listError);
            throw listError;
        }
        
        // إزالة من الحالة المحلية
        lists = lists.filter(list => list.id !== id);
        renderLists();
        
        // إذا كانت القائمة المحذوفة هي المحددة، اختر أخرى أو أظهر الحالة الفارغة
        if (currentListId === id) {
            if (lists.length > 0) {
                selectList(lists[0].id);
            } else {
                currentListId = null;
                showEmptyState('لا توجد قوائم متاحة. أنشئ قائمة جديدة!');
            }
        }
        
        showNotification('تم حذف القائمة بنجاح', 'success');
        await loadStats();
        
    } catch (error) {
        console.error('❌ خطأ في حذف القائمة:', error);
        showNotification('فشل حذف القائمة', 'error');
    }
}

// ============================================
// عمليات CRUD للمهام
// ============================================

// إنشاء: إنشاء مهمة جديدة
async function createTask() {
    if (!currentListId) {
        showNotification('الرجاء اختيار قائمة أولاً', 'warning');
        return;
    }
    
    const text = taskTextInput.value.trim();
    
    if (!text) {
        showNotification('الرجاء إدخال وصف المهمة', 'warning');
        taskTextInput.focus();
        return;
    }
    
    if (text.length > 200) {
        showNotification('المهمة يجب أن تكون 200 حرفاً أو أقل', 'warning');
        return;
    }
    
    try {
        saveTaskBtn.disabled = true;
        saveTaskBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإضافة...';
        
        console.log('➕ إنشاء مهمة للقائمة:', currentListId);
        
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { data, error } = await supabaseClient
            .from('tasks')
            .insert([{ 
                list_id: currentListId,
                text: text,
                completed: false,
                created_at: new Date().toISOString()
            }])
            .select();
        
        if (error) {
            console.error('❌ خطأ في إنشاء المهمة:', error);
            throw error;
        }
        
        console.log('✅ المهمة المنشأة:', data);
        
        if (data && data.length > 0) {
            tasks.push(data[0]);
            renderTasks();
            hideTaskForm();
            showNotification('تمت إضافة المهمة بنجاح', 'success');
            await updateListStats();
            await loadStats();
        }
    } catch (error) {
        console.error('❌ خطأ في createTask:', error);
        showNotification('فشل إضافة المهمة', 'error');
    } finally {
        saveTaskBtn.disabled = false;
        saveTaskBtn.innerHTML = '<i class="fas fa-check"></i> إضافة المهمة';
    }
}

// قراءة: تحميل مهام القائمة الحالية
async function loadTasks(listId) {
    console.log('🔍 جاري تحميل المهام للقائمة:', listId);
    
    if (!listId) {
        console.log('❌ لم يتم اختيار قائمة');
        showEmptyState('الرجاء اختيار قائمة أولاً');
        return;
    }
    
    try {
        // إظهار التحميل
        tasksLoading.style.display = 'block';
        tasksContainer.innerHTML = '';
        emptyState.style.display = 'none';
        
        console.log('📤 جلب المهام من Supabase...');
        
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { data, error } = await supabaseClient
            .from('tasks')
            .select('*')
            .eq('list_id', listId)
            .order('created_at', { ascending: true });
        
        if (error) {
            console.error('❌ خطأ في تحميل المهام:', error);
            throw error;
        }
        
        console.log('✅ المهام المحملة:', data?.length || 0, 'مهمة');
        
        tasks = data || [];
        
        if (tasks.length === 0) {
            showEmptyState('لا توجد مهام في هذه القائمة. أضف مهمتك الأولى!');
        } else {
            renderTasks();
        }
        
        updateListStats();
        
    } catch (error) {
        console.error('❌ خطأ في loadTasks:', error);
        showNotification('فشل تحميل المهام', 'error');
        showEmptyState('فشل تحميل المهام. الرجاء المحاولة مرة أخرى.');
    } finally {
        // إخفاء التحميل
        tasksLoading.style.display = 'none';
    }
}

// تحديث: تبديل حالة إكمال المهمة
// تحديث: تبديل حالة إكمال المهمة
// تحديث: تبديل حالة إكمال المهمة
async function toggleTaskCompletion(taskId) {
    console.log(`🔄 تحديث حالة المهمة ${taskId}`);
    
    try {
        // التحقق من صحة taskId
        if (!taskId) {
            console.error('❌ taskId غير صالح:', taskId);
            return;
        }

        // العثور على المهمة في المصفوفة المحلية
        const taskIndex = tasks.findIndex(task => task.id === taskId);
        if (taskIndex === -1) {
            console.error('❌ المهمة غير موجودة:', taskId);
            return;
        }

        // تبديل الحالة
        const newCompleted = !tasks[taskIndex].completed;
        
        console.log(`📤 تحديث المهمة ${taskId} إلى ${newCompleted}`);

        // ✅ التصحيح: استخدام supabaseClient بدلاً من supabase
        const { data, error } = await supabaseClient
            .from('tasks')
            .update({ 
                completed: newCompleted,
                updated_at: new Date().toISOString()
            })
            .eq('id', taskId)
            .select();

        if (error) {
            console.error('❌ خطأ في تحديث المهمة:', error);
            
            // عرض تفاصيل الخطأ
            showNotification(`خطأ في تحديث المهمة: ${error.message}`, 'error');
            return;
        }

        console.log('✅ تم تحديث المهمة:', data);
        
        // تحديث المصفوفة المحلية
        if (data && data.length > 0) {
            tasks[taskIndex] = data[0];
        } else {
            tasks[taskIndex].completed = newCompleted;
        }
        
        // إعادة عرض المهام
        renderTasks();
        
        // تحديث الإحصائيات
        await updateListStats();
        await loadStats();
        
        // إشعار للمستخدم
        showNotification(`تم ${newCompleted ? 'إكمال' : 'إلغاء إكمال'} المهمة`, 'success');
        
    } catch (error) {
        console.error('❌ خطأ غير متوقع:', error);
        showNotification('حدث خطأ غير متوقع', 'error');
    }
}

// دالة fallback للتحديث
async function toggleTaskFallback(taskId, completed) {
    console.log('🔄 استخدام fallback للتحديث');
    
    try {
        // تحديث في المصفوفة المحلية
        const taskIndex = tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex].completed = completed;
            tasks[taskIndex].updated_at = new Date().toISOString();
            
            // حفظ في localStorage
            localStorage.setItem(`task_${currentListId}`, JSON.stringify(tasks));
            
            // إعادة العرض
            renderTasks();
            await updateListStats();
            
            showNotification('تم الحفظ محلياً (حالة عدم اتصال)', 'warning');
        }
    } catch (error) {
        console.error('❌ خطأ في fallback:', error);
    }
}

// تحديث: تعديل نص المهمة
async function updateTask(id, newText) {
    if (!newText.trim()) {
        showNotification('المهمة لا يمكن أن تكون فارغة', 'warning');
        return;
    }
    
    if (newText.length > 200) {
        showNotification('المهمة يجب أن تكون 200 حرفاً أو أقل', 'warning');
        return;
    }
    
    try {
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { error } = await supabaseClient
            .from('tasks')
            .update({ text: newText })
            .eq('id', id);
        
        if (error) throw error;
        
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex].text = newText;
            renderTasks();
            showNotification('تم تحديث المهمة بنجاح', 'success');
        }
    } catch (error) {
        console.error('❌ خطأ في تحديث المهمة:', error);
        showNotification('فشل تحديث المهمة', 'error');
    }
}

// حذف: حذف مهمة
async function deleteTask(id) {
    try {
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { error } = await supabaseClient
            .from('tasks')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        tasks = tasks.filter(task => task.id !== id);
        renderTasks();
        showNotification('تم حذف المهمة بنجاح', 'success');
        await updateListStats();
        await loadStats();
        
    } catch (error) {
        console.error('❌ خطأ في حذف المهمة:', error);
        showNotification('فشل حذف المهمة', 'error');
    }
}

// ============================================
// عرض الواجهة
// ============================================

// عرض القوائم في الشريط الجانبي
function renderLists() {
    listsContainer.innerHTML = '';
    
    if (lists.length === 0) {
        listsContainer.innerHTML = `
            <div class="empty-state">
                <p>لا توجد قوائم بعد. أنشئ قائمتك الأولى!</p>
            </div>
        `;
        return;
    }
    
    lists.forEach(list => {
        const listItem = document.createElement('div');
        listItem.className = `list-item ${list.id === currentListId ? 'active' : ''}`;
        listItem.dataset.id = list.id;
        
        // حساب عدد المهام في هذه القائمة
        const taskCount = tasks.filter(task => task.list_id === list.id).length;
        
        listItem.innerHTML = `
            <div class="list-content">
                <i class="fas fa-folder list-icon"></i>
                <span class="list-name" title="${escapeHtml(list.name)}">
                    ${escapeHtml(list.name)}
                </span>
                ${taskCount > 0 ? `<span class="list-count">${taskCount}</span>` : ''}
            </div>
            <div class="list-actions">
                <button class="action-btn edit-list" title="تعديل القائمة">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete delete-list" title="حذف القائمة">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        // إضافة معالج النقر لاختيار القائمة
        listItem.querySelector('.list-content').addEventListener('click', () => {
            selectList(list.id);
        });
        
        // إضافة معالج التعديل
        listItem.querySelector('.edit-list').addEventListener('click', (e) => {
            e.stopPropagation();
            editList(list);
        });
        
        // إضافة معالج الحذف
        listItem.querySelector('.delete-list').addEventListener('click', (e) => {
            e.stopPropagation();
            confirmDeleteList(list);
        });
        
        listsContainer.appendChild(listItem);
    });
}

// عرض المهام في المحتوى الرئيسي
function renderTasks() {
    tasksContainer.innerHTML = '';
    
    // فصل المهام المكتملة وغير المكتملة
    const incompleteTasks = tasks.filter(task => !task.completed);
    const completedTasks = tasks.filter(task => task.completed);
    
    // عرض المهام غير المكتملة أولاً
    if (incompleteTasks.length > 0) {
        incompleteTasks.forEach(task => {
            tasksContainer.appendChild(createTaskElement(task));
        });
    }
    
    // إضافة فصل إذا كان هناك كلا النوعين من المهام
    if (incompleteTasks.length > 0 && completedTasks.length > 0) {
        const separator = document.createElement('div');
        separator.className = 'completed-section';
        separator.innerHTML = `
            <div class="section-title">
                <i class="fas fa-check-circle"></i>
                <span>المهام المكتملة (${completedTasks.length})</span>
            </div>
        `;
        tasksContainer.appendChild(separator);
    }
    
    // عرض المهام المكتملة
    if (completedTasks.length > 0) {
        completedTasks.forEach(task => {
            tasksContainer.appendChild(createTaskElement(task));
        });
    }
    
    // إخفاء الحالة الفارغة
    hideEmptyState();
}

// إنشاء عنصر مهمة واحد
function createTaskElement(task) {
    const taskItem = document.createElement('div');
    taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
    taskItem.dataset.id = task.id;
    
    // تنسيق وقت الإنشاء والإكمال
    const createdTime = formatTaskTime(task.created_at);
    let completedTime = '';
    
    if (task.completed && task.completed_at) {
        completedTime = `
            <div class="task-time completed">
                <i class="fas fa-check-circle"></i>
                <span>مكتملة منذ: ${formatCompletionTime(task.completed_at)}</span>
            </div>
        `;
    }
    
    taskItem.innerHTML = `
        <div class="task-content">
            <div class="task-checkbox">
                <input type="checkbox" id="task-${task.id}" ${task.completed ? 'checked' : ''}>
                <label for="task-${task.id}"></label>
            </div>
            <span class="task-text">${escapeHtml(task.text)}</span>
            <input type="text" class="task-input" value="${escapeHtml(task.text)}" maxlength="200">
            <div class="task-actions">
                <button class="action-btn edit-task" title="تعديل المهمة">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete delete-task" title="حذف المهمة">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
        <div class="task-meta">
            <div class="task-time">
                <i class="fas fa-clock"></i>
                <span>أنشئت: ${createdTime}</span>
            </div>
            ${completedTime}
        </div>
    `;
    
    // إضافة معالج خانة الاختيار
    const checkbox = taskItem.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
        toggleTaskCompletion(task.id);
    });
    
    // إضافة معالج التعديل
    const editBtn = taskItem.querySelector('.edit-task');
    const taskText = taskItem.querySelector('.task-text');
    const taskInput = taskItem.querySelector('.task-input');
    
    editBtn.addEventListener('click', () => {
        taskText.style.display = 'none';
        taskInput.style.display = 'block';
        taskInput.classList.add('active');
        taskInput.focus();
        taskInput.select();
    });
    
    // حفظ عند الضغط على Enter
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            updateTask(task.id, taskInput.value.trim());
        }
    });
    
    // إلغاء عند الضغط على Escape
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            taskText.style.display = 'block';
            taskInput.style.display = 'none';
            taskInput.classList.remove('active');
        }
    });
    
    // حفظ عند فقدان التركيز
    taskInput.addEventListener('blur', () => {
        setTimeout(() => {
            if (taskInput.style.display === 'block') {
                updateTask(task.id, taskInput.value.trim());
            }
        }, 100);
    });
    
    // إضافة معالج الحذف
    taskItem.querySelector('.delete-task').addEventListener('click', () => {
        confirmDeleteTask(task);
    });
    
    return taskItem;
}

// ============================================
// إدارة حالة الواجهة
// ============================================

function selectList(listId) {
    currentListId = listId;
    const selectedList = lists.find(list => list.id === listId);
    
    if (selectedList) {
        currentListTitle.textContent = selectedList.name;
        
        // تحديث الحالة النشطة في الشريط الجانبي
        document.querySelectorAll('.list-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.id === listId) {
                item.classList.add('active');
            }
        });
        
        // تحميل المهام لهذه القائمة
        loadTasks(listId);
    }
}

function showListForm() {
    newListForm.classList.add('active');
    listNameInput.focus();
    isAddingList = true;
}

function hideListForm() {
    newListForm.classList.remove('active');
    listNameInput.value = '';
    isAddingList = false;
}

function showTaskForm() {
    if (!currentListId) {
        showNotification('الرجاء اختيار قائمة أولاً', 'warning');
        return;
    }
    
    newTaskForm.classList.add('active');
    taskTextInput.focus();
    isAddingTask = true;
    emptyState.style.display = 'none';
}

function hideTaskForm() {
    newTaskForm.classList.remove('active');
    taskTextInput.value = '';
    isAddingTask = false;
}

function showEmptyState(message = 'لا توجد مهام') {
    emptyStateMessage.textContent = message;
    emptyState.style.display = 'flex';
    tasksContainer.style.display = 'none';
}

function hideEmptyState() {
    emptyState.style.display = 'none';
    tasksContainer.style.display = 'flex';
}

// ============================================
// تعديل القوائم
// ============================================

function editList(list) {
    const newName = prompt('أدخل اسم القائمة الجديد:', list.name);
    
    if (newName !== null && newName.trim() !== '' && newName !== list.name) {
        if (newName.length > 30) {
            showNotification('اسم القائمة يجب أن يكون 30 حرفاً أو أقل', 'warning');
            return;
        }
        updateList(list.id, newName.trim());
    }
}

function confirmDeleteList(list) {
    const taskCount = tasks.filter(t => t.list_id === list.id).length;
    
    modalTitle.textContent = 'حذف القائمة';
    modalMessage.textContent = taskCount > 0 
        ? `هل أنت متأكد من حذف "${list.name}" و ${taskCount} مهمة${taskCount !== 1 ? 'ات' : ''}؟ هذا الإجراء لا يمكن التراجع عنه.`
        : `هل أنت متأكد من حذف "${list.name}"؟`;
    
    pendingAction = () => deleteList(list.id);
    showModal();
}

function confirmDeleteTask(task) {
    modalTitle.textContent = 'حذف المهمة';
    modalMessage.textContent = `هل أنت متأكد من حذف "${task.text.substring(0, 50)}${task.text.length > 50 ? '...' : ''}"؟`;
    
    pendingAction = () => deleteTask(task.id);
    showModal();
}

// ============================================
// الإحصائيات
// ============================================

async function loadStats() {
    try {
        // الحصول على إجمالي المهام
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { count: totalTasks, error: totalError } = await supabaseClient
            .from('tasks')
            .select('*', { count: 'exact', head: true });
        
        if (totalError) throw totalError;
        
        // الحصول على المهام المكتملة
        // ✅ تم التصحيح هنا: استخدام supabaseClient
        const { count: completedTasks, error: completedError } = await supabaseClient
            .from('tasks')
            .select('*', { count: 'exact', head: true })
            .eq('completed', true);
        
        if (completedError) throw completedError;
        
        const total = totalTasks || 0;
        const completed = completedTasks || 0;
        const pending = total - completed;
        
        totalTasksElement.textContent = total;
        completedTasksElement.textContent = completed;
        pendingTasksElement.textContent = pending;
        
    } catch (error) {
        console.error('❌ خطأ في تحميل الإحصائيات:', error);
        totalTasksElement.textContent = '0';
        completedTasksElement.textContent = '0';
        pendingTasksElement.textContent = '0';
    }
}

async function updateListStats() {
    if (!currentListId) return;
    
    const currentTasks = tasks.filter(task => task.list_id === currentListId);
    const completed = currentTasks.filter(task => task.completed).length;
    const total = currentTasks.length;
    const pending = total - completed;
    
    currentListStats.textContent = `${total} مهمة • ${completed} مكتملة • ${pending} قيد الانتظار`;
}

// ============================================
// إدارة النوافذ المنبثقة
// ============================================

function showModal() {
    confirmationModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideModal() {
    confirmationModal.classList.remove('active');
    document.body.style.overflow = 'auto';
    pendingAction = null;
}

function executePendingAction() {
    if (pendingAction) {
        pendingAction();
        hideModal();
    }
}

// ============================================
// وظائف مساعدة
// ============================================

function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="fas ${icons[type] || 'fa-info-circle'}"></i>
        <div class="notification-content">
            <p>${message}</p>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // إضافة معالج زر الإغلاق
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });
    
    if (container) {
        container.appendChild(notification);
    }
    
    // الإزالة التلقائية بعد 5 ثوانٍ
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatTaskTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `قبل ${diffMins} دقيقة`;
    if (diffHours < 24) return `قبل ${diffHours} ساعة`;
    if (diffDays < 7) return `قبل ${diffDays} يوم`;
    
    return date.toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatCompletionTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'الآن';
    if (diffMins < 60) return `${diffMins} دقيقة`;
    if (diffHours < 24) return `${diffHours} ساعة`;
    if (diffDays < 7) return `${diffDays} يوم`;
    
    return date.toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function updateUI() {
    // تحديث الواجهة عند تغيير الحجم
    if (window.innerWidth < 768) {
        document.querySelectorAll('.task-actions').forEach(actions => {
            actions.style.opacity = '1';
        });
    } else {
        document.querySelectorAll('.task-actions').forEach(actions => {
            actions.style.opacity = '';
        });
    }
}