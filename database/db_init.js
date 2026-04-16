const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Конфигурация
const DB_PATH = path.join(__dirname, 'pizza_app.db');
const SQL_FILES = [
    'backup/schema.sql',      // файл со схемой БД
    'backup/seed.sql'         // файл с тестовыми данными
];

/**
 * Читает SQL файл и разбивает на отдельные запросы
 * Поддерживает многострочные запросы и комментарии
 */
function readSQLFile(filePath) {
    console.log(`Чтение файла: ${filePath}`);
    
    const sql = fs.readFileSync(filePath, 'utf8');
    
    // Удаляем комментарии (-- и /* */)
    const withoutComments = sql
        .replace(/--.*$/gm, '')          // однострочные комментарии
        .replace(/\/\*[\s\S]*?\*\//g, ''); // многострочные комментарии
    
    // Разбиваем на отдельные запросы по точке с запятой
    // Но сохраняем точки с запятой внутри триггеров и представлений
    const statements = [];
    let currentStatement = '';
    let inTrigger = false;
    
    const lines = withoutComments.split('\n');
    
    for (const line of lines) {
        const trimmedLine = line.trim();
        
        if (trimmedLine === '') continue;
        
        // Проверяем начало триггера
        if (trimmedLine.toUpperCase().includes('CREATE TRIGGER')) {
            inTrigger = true;
        }
        
        currentStatement += line + '\n';
        
        // Если это конец запроса (; и не внутри триггера)
        if (trimmedLine.endsWith(';') && !inTrigger) {
            statements.push(currentStatement.trim());
            currentStatement = '';
        }
        
        // Проверяем конец триггера (END;)
        if (inTrigger && trimmedLine.toUpperCase() === 'END;') {
            inTrigger = false;
            statements.push(currentStatement.trim());
            currentStatement = '';
        }
    }
    
    // Добавляем последний запрос, если есть
    if (currentStatement.trim()) {
        statements.push(currentStatement.trim());
    }
    
    console.log(`   Найдено ${statements.length} SQL запросов`);
    return statements.filter(stmt => stmt.length > 0);
}

/**
 * Выполняет массив SQL запросов в рамках одной БД
 */
async function executeSQL(db, statements, fileDescription) {
    console.log(`\n Выполнение ${fileDescription}...`);
    
    return new Promise((resolve, reject) => {
        // Используем serialize для последовательного выполнения
        db.serialize(() => {
            db.run('BEGIN TRANSACTION');
            
            let successCount = 0;
            let errorCount = 0;
            
            statements.forEach((sql, index) => {
                db.run(sql, function(err) {
                    if (err) {
                        console.error(`Ошибка в запросе #${index + 1}:`);
                        console.error(`   ${sql.substring(0, 100)}...`);
                        console.error(`   ${err.message}`);
                        errorCount++;
                        
                        // Продолжаем выполнение, но записываем ошибку
                    } else {
                        successCount++;
                    }
                });
            });
            
            db.run('COMMIT', (err) => {
                if (err) {
                    console.error('Ошибка при коммите транзакции:', err.message);
                    reject(err);
                } else {
                    console.log(`Выполнено успешно: ${successCount} запросов`);
                    if (errorCount > 0) {
                        console.log(`Ошибок: ${errorCount} (проверьте логи выше)`);
                    }
                    resolve({ success: successCount, errors: errorCount });
                }
            });
        });
    });
}

/**
 * Проверяет существование файлов
 */
function validateSQLFiles() {
    const existingFiles = [];
    const missingFiles = [];
    
    for (const file of SQL_FILES) {
        const filePath = path.join(__dirname, file);
        if (fs.existsSync(filePath)) {
            existingFiles.push(filePath);
        } else {
            missingFiles.push(file);
        }
    }
    
    if (missingFiles.length > 0) {
        console.error('Отсутствуют SQL файлы:', missingFiles.join(', '));
        console.log('\nСоздайте файлы schema.sql и data.sql в той же директории');
        process.exit(1);
    }
    
    return existingFiles;
}

/**
 * Основная функция
 */
async function setupDatabase() {
    console.log('Инициализация базы данных Pizza App\n');
    console.log('=' .repeat(50));
    
    // Проверяем наличие SQL файлов
    const sqlFiles = validateSQLFiles();
    
    // Удаляем существующую БД если нужно
    if (fs.existsSync(DB_PATH)) {
        console.log(`Удаление существующей БД: ${DB_PATH}`);
        fs.unlinkSync(DB_PATH);
    }
    
    // Создаем новое подключение к БД
    const db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
            console.error('Ошибка создания БД:', err.message);
            process.exit(1);
        }
        console.log(`Создана новая БД: ${DB_PATH}`);
    });
    
    try {
        // Читаем и выполняем schema.sql
        console.log('\n Чтение схемы...');
        const schemaStatements = readSQLFile(path.join(__dirname, SQL_FILES[0]));
        await executeSQL(db, schemaStatements, 'схемы БД');
        
        // Читаем и выполняем data.sql
        console.log('\n Чтение данных...');
        const dataStatements = readSQLFile(path.join(__dirname, SQL_FILES[1]));
        await executeSQL(db, dataStatements, 'тестовых данных');
        
        // Проверяем результат
        console.log('\n Проверка созданных таблиц...');
        await verifyDatabase(db);
        
        console.log('\n' + '=' .repeat(50));
        console.log(' База данных успешно создана и наполнена!');
        console.log(` Путь: ${DB_PATH}`);
        
    } catch (error) {
        console.error(' Критическая ошибка:', error);
        process.exit(1);
    } finally {
        db.close((err) => {
            if (err) {
                console.error(' Ошибка при закрытии БД:', err.message);
            } else {
                console.log(' Соединение с БД закрыто');
            }
        });
    }
}

/**
 * Проверяет созданные таблицы и выводит статистику
 */
async function verifyDatabase(db) {
    return new Promise((resolve, reject) => {
        db.all(`
            SELECT 
                name,
                sql
            FROM sqlite_master 
            WHERE type='table' 
            ORDER BY name
        `, (err, tables) => {
            if (err) {
                console.error(' Ошибка при проверке таблиц:', err.message);
                reject(err);
                return;
            }
            
            console.log('\n Созданные таблицы:');
            tables.forEach(table => {
                console.log(`    ${table.name}`);
            });
            
            // Получаем количество записей в каждой таблице
            const promises = tables.map(table => {
                return new Promise((resolveCount, rejectCount) => {
                    db.get(`SELECT COUNT(*) as count FROM ${table.name}`, (err, row) => {
                        if (err) {
                            console.log(`    ${table.name}: ошибка подсчета`);
                            resolveCount(null);
                        } else {
                            console.log(`    ${table.name}: ${row.count} записей`);
                            resolveCount(row.count);
                        }
                    });
                });
            });
            
            Promise.all(promises).then(() => resolve());
        });
    });
}



// Запускаем скрипт
if (require.main === module) {
    // Проверяем аргументы командной строки
    const args = process.argv.slice(2);
    
    setupDatabase().catch(console.error);
}

module.exports = { setupDatabase, readSQLFile, executeSQL };