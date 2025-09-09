import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import {
  schoolsTable,
  teachersTable,
  subjectsTable,
  classesTable,
  academicYearsTable,
  additionalTasksTable,
  scheduleTemplatesTable,
  timeSlotsTable,
  skTemplatesTable
} from '../db/schema';
import { initializeDatabase } from '../handlers/initialize_database';
import { eq } from 'drizzle-orm';

describe('initializeDatabase', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should initialize database with seed data successfully', async () => {
    const result = await initializeDatabase();

    expect(result.success).toBe(true);
    expect(result.message).toEqual('Database initialized successfully with seed data');
  });

  it('should create default school data', async () => {
    await initializeDatabase();

    const schools = await db.select().from(schoolsTable).execute();
    
    expect(schools).toHaveLength(1);
    expect(schools[0].name).toEqual('SMA Negeri 1 Jakarta');
    expect(schools[0].npsn).toEqual('20104001');
    expect(schools[0].address).toEqual('Jl. Pendidikan No. 123, Jakarta Pusat, DKI Jakarta');
    expect(schools[0].principal_name).toEqual('Dr. Ahmad Suryanto, M.Pd');
    expect(schools[0].principal_nip).toEqual('196512071990031002');
    expect(schools[0].created_at).toBeInstanceOf(Date);
  });

  it('should create sample teachers', async () => {
    await initializeDatabase();

    const teachers = await db.select().from(teachersTable).execute();
    
    expect(teachers).toHaveLength(3);
    
    const teacher1 = teachers.find(t => t.name === 'Prof. Siti Nurhaliza, S.Pd., M.Si.');
    expect(teacher1).toBeDefined();
    expect(teacher1!.nip_nuptk).toEqual('196801152000032001');
    expect(teacher1!.education).toEqual('S2 Matematika');
    expect(teacher1!.start_date).toEqual('2000-01-15');
    
    const teacher2 = teachers.find(t => t.name === 'Drs. Budi Santoso, M.Pd.');
    expect(teacher2).toBeDefined();
    expect(teacher2!.nip_nuptk).toEqual('197005102001031001');
    expect(teacher2!.education).toEqual('S2 Fisika');
  });

  it('should create core subjects with correct time allocations', async () => {
    await initializeDatabase();

    const subjects = await db.select().from(subjectsTable).execute();
    
    expect(subjects).toHaveLength(10);
    
    const mathSubject = subjects.find(s => s.code === 'MTK');
    expect(mathSubject).toBeDefined();
    expect(mathSubject!.name).toEqual('Matematika');
    expect(mathSubject!.time_allocation).toEqual(4);
    
    const physicsSubject = subjects.find(s => s.code === 'FIS');
    expect(physicsSubject).toBeDefined();
    expect(physicsSubject!.name).toEqual('Fisika');
    expect(physicsSubject!.time_allocation).toEqual(4);
    
    const historySubject = subjects.find(s => s.code === 'SEJ');
    expect(historySubject).toBeDefined();
    expect(historySubject!.name).toEqual('Sejarah');
    expect(historySubject!.time_allocation).toEqual(2);
  });

  it('should create sample classes with proper structure', async () => {
    await initializeDatabase();

    const classes = await db.select().from(classesTable).execute();
    
    expect(classes).toHaveLength(6);
    
    const class10A = classes.find(c => c.name === '10 MIPA 1');
    expect(class10A).toBeDefined();
    expect(class10A!.level).toEqual(10);
    expect(class10A!.group).toEqual('A');
    
    const class12A = classes.find(c => c.name === '12 MIPA 2');
    expect(class12A).toBeDefined();
    expect(class12A!.level).toEqual(12);
    expect(class12A!.group).toEqual('A');
  });

  it('should create current academic year', async () => {
    await initializeDatabase();

    const academicYears = await db.select().from(academicYearsTable).execute();
    
    expect(academicYears).toHaveLength(1);
    expect(academicYears[0].year).toEqual('2024/2025');
    expect(academicYears[0].semester).toEqual(1);
    expect(academicYears[0].curriculum).toEqual('Kurikulum Merdeka');
    expect(academicYears[0].total_time_allocation).toEqual(42);
  });

  it('should create additional tasks with equivalents', async () => {
    await initializeDatabase();

    const additionalTasks = await db.select().from(additionalTasksTable).execute();
    
    expect(additionalTasks).toHaveLength(4);
    
    const waliKelas = additionalTasks.find(t => t.name === 'Wali Kelas');
    expect(waliKelas).toBeDefined();
    expect(waliKelas!.equivalent).toEqual(2);
    expect(waliKelas!.description).toEqual('Bertanggung jawab atas pembinaan siswa dalam satu kelas');
    
    const kepalaLab = additionalTasks.find(t => t.name === 'Kepala Laboratorium');
    expect(kepalaLab).toBeDefined();
    expect(kepalaLab!.equivalent).toEqual(4);
  });

  it('should create schedule template with time slots', async () => {
    await initializeDatabase();

    const templates = await db.select().from(scheduleTemplatesTable).execute();
    
    expect(templates).toHaveLength(1);
    expect(templates[0].name).toEqual('Jadwal Reguler SMA');
    expect(templates[0].description).toEqual('Template jadwal standar untuk SMA dengan 8 jam pelajaran per hari');

    const timeSlots = await db.select().from(timeSlotsTable).execute();
    
    // Should have time slots for 5 days (Senin-Jumat)
    expect(timeSlots.length).toBeGreaterThan(30);
    
    // Check Monday's first period
    const mondayFirst = timeSlots.find(ts => ts.day === 'Senin' && ts.period === 1);
    expect(mondayFirst).toBeDefined();
    expect(mondayFirst!.start_time).toEqual('07:00');
    expect(mondayFirst!.end_time).toEqual('07:45');
    expect(mondayFirst!.duration).toEqual(45);
    expect(mondayFirst!.slot_type).toEqual('belajar');
    
    // Check break time exists
    const breakTime = timeSlots.find(ts => ts.slot_type === 'istirahat');
    expect(breakTime).toBeDefined();
    
    // Check Friday has special schedule (shalat_dzuhur)
    const fridayPrayer = timeSlots.find(ts => ts.day === 'Jumat' && ts.slot_type === 'shalat_dzuhur');
    expect(fridayPrayer).toBeDefined();
    expect(fridayPrayer!.duration).toEqual(105);
  });

  it('should create SK template with proper content', async () => {
    await initializeDatabase();

    const skTemplates = await db.select().from(skTemplatesTable).execute();
    
    expect(skTemplates).toHaveLength(1);
    expect(skTemplates[0].name).toEqual('SK Pembagian Tugas Mengajar');
    expect(skTemplates[0].content).toContain('KEPUTUSAN KEPALA SEKOLAH');
    expect(skTemplates[0].content).toContain('{{school_name}}');
    expect(skTemplates[0].content).toContain('{{academic_year}}');
    expect(skTemplates[0].content).toContain('{{principal_name}}');
    expect(skTemplates[0].content).toContain('{{principal_nip}}');
  });

  it('should return already initialized message when database has existing data', async () => {
    // First initialization
    await initializeDatabase();
    
    // Second initialization should detect existing data
    const result = await initializeDatabase();
    
    expect(result.success).toBe(true);
    expect(result.message).toEqual('Database already initialized');
    
    // Verify no duplicate data was created
    const schools = await db.select().from(schoolsTable).execute();
    expect(schools).toHaveLength(1);
    
    const teachers = await db.select().from(teachersTable).execute();
    expect(teachers).toHaveLength(3);
  });

  it('should verify all seeded data has proper timestamps', async () => {
    await initializeDatabase();

    // Check schools have timestamps
    const schools = await db.select().from(schoolsTable).execute();
    schools.forEach(school => {
      expect(school.created_at).toBeInstanceOf(Date);
      expect(school.updated_at).toBeInstanceOf(Date);
    });

    // Check teachers have timestamps
    const teachers = await db.select().from(teachersTable).execute();
    teachers.forEach(teacher => {
      expect(teacher.created_at).toBeInstanceOf(Date);
      expect(teacher.updated_at).toBeInstanceOf(Date);
      expect(typeof teacher.start_date).toEqual('string');
    });

    // Check subjects have timestamps
    const subjects = await db.select().from(subjectsTable).execute();
    subjects.forEach(subject => {
      expect(subject.created_at).toBeInstanceOf(Date);
      expect(subject.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should create time slots for all weekdays with correct template reference', async () => {
    await initializeDatabase();

    const templates = await db.select().from(scheduleTemplatesTable).execute();
    const template = templates[0];
    
    const timeSlots = await db.select()
      .from(timeSlotsTable)
      .where(eq(timeSlotsTable.template_id, template.id))
      .execute();

    // Verify all days are present
    const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
    days.forEach(day => {
      const daySlots = timeSlots.filter(ts => ts.day === day);
      expect(daySlots.length).toBeGreaterThan(0);
      
      // Each day should have learning periods
      const learningSlots = daySlots.filter(ts => ts.slot_type === 'belajar');
      expect(learningSlots.length).toBeGreaterThan(0);
      
      // Each day should have break times (except possibly Friday)
      if (day !== 'Jumat') {
        const breakSlots = daySlots.filter(ts => ts.slot_type === 'istirahat');
        expect(breakSlots.length).toBeGreaterThan(0);
      }
    });

    // Verify Friday has special prayer time
    const fridaySlots = timeSlots.filter(ts => ts.day === 'Jumat');
    const prayerSlots = fridaySlots.filter(ts => ts.slot_type === 'shalat_dzuhur');
    expect(prayerSlots).toHaveLength(1);
  });
});