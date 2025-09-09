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

/**
 * Database initialization handler
 * This handler is responsible for setting up the database with initial data,
 * creating necessary tables, and performing any required migrations or seeding.
 */
export async function initializeDatabase(): Promise<{ success: boolean; message: string }> {
  try {
    // Check if database is already initialized by looking for existing data
    const existingSchools = await db.select().from(schoolsTable).limit(1).execute();
    if (existingSchools.length > 0) {
      return {
        success: true,
        message: 'Database already initialized'
      };
    }

    // Initialize with seed data
    await seedInitialData();

    return {
      success: true,
      message: 'Database initialized successfully with seed data'
    };
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
}

/**
 * Seeds the database with initial data required for the school management system
 */
async function seedInitialData(): Promise<void> {
  // Seed default school
  const [school] = await db.insert(schoolsTable)
    .values({
      name: 'SMA Negeri 1 Jakarta',
      npsn: '20104001',
      address: 'Jl. Pendidikan No. 123, Jakarta Pusat, DKI Jakarta',
      principal_name: 'Dr. Ahmad Suryanto, M.Pd',
      principal_nip: '196512071990031002'
    })
    .returning()
    .execute();

  // Seed sample teachers
  const teachers = await db.insert(teachersTable)
    .values([
      {
        name: 'Prof. Siti Nurhaliza, S.Pd., M.Si.',
        nip_nuptk: '196801152000032001',
        start_date: '2000-01-15',
        education: 'S2 Matematika'
      },
      {
        name: 'Drs. Budi Santoso, M.Pd.',
        nip_nuptk: '197005102001031001',
        start_date: '2001-03-10',
        education: 'S2 Fisika'
      },
      {
        name: 'Dr. Rina Wulandari, S.S., M.Hum.',
        nip_nuptk: '198203151999032002',
        start_date: '1999-03-15',
        education: 'S3 Bahasa Indonesia'
      }
    ])
    .returning()
    .execute();

  // Seed core subjects
  const subjects = await db.insert(subjectsTable)
    .values([
      { code: 'MTK', name: 'Matematika', time_allocation: 4 },
      { code: 'FIS', name: 'Fisika', time_allocation: 4 },
      { code: 'KIM', name: 'Kimia', time_allocation: 4 },
      { code: 'BIO', name: 'Biologi', time_allocation: 4 },
      { code: 'BIN', name: 'Bahasa Indonesia', time_allocation: 4 },
      { code: 'BING', name: 'Bahasa Inggris', time_allocation: 4 },
      { code: 'SEJ', name: 'Sejarah', time_allocation: 2 },
      { code: 'GEO', name: 'Geografi', time_allocation: 3 },
      { code: 'EKO', name: 'Ekonomi', time_allocation: 3 },
      { code: 'SOC', name: 'Sosiologi', time_allocation: 3 }
    ])
    .returning()
    .execute();

  // Seed sample classes
  const classes = await db.insert(classesTable)
    .values([
      { level: 10, group: 'A', name: '10 MIPA 1' },
      { level: 10, group: 'A', name: '10 MIPA 2' },
      { level: 11, group: 'A', name: '11 MIPA 1' },
      { level: 11, group: 'A', name: '11 MIPA 2' },
      { level: 12, group: 'A', name: '12 MIPA 1' },
      { level: 12, group: 'A', name: '12 MIPA 2' }
    ])
    .returning()
    .execute();

  // Seed current academic year
  const [academicYear] = await db.insert(academicYearsTable)
    .values({
      year: '2024/2025',
      semester: 1,
      curriculum: 'Kurikulum Merdeka',
      total_time_allocation: 42
    })
    .returning()
    .execute();

  // Seed additional tasks
  const additionalTasks = await db.insert(additionalTasksTable)
    .values([
      { 
        name: 'Wali Kelas',
        description: 'Bertanggung jawab atas pembinaan siswa dalam satu kelas',
        equivalent: 2
      },
      {
        name: 'Koordinator Mata Pelajaran',
        description: 'Mengkoordinasi kegiatan pembelajaran mata pelajaran tertentu',
        equivalent: 3
      },
      {
        name: 'Pembina OSIS',
        description: 'Membimbing kegiatan organisasi siswa intra sekolah',
        equivalent: 2
      },
      {
        name: 'Kepala Laboratorium',
        description: 'Mengelola dan mengawasi kegiatan laboratorium',
        equivalent: 4
      }
    ])
    .returning()
    .execute();

  // Seed default schedule template
  const [scheduleTemplate] = await db.insert(scheduleTemplatesTable)
    .values({
      name: 'Jadwal Reguler SMA',
      description: 'Template jadwal standar untuk SMA dengan 8 jam pelajaran per hari'
    })
    .returning()
    .execute();

  // Seed time slots for the template
  const timeSlots = [];
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  
  for (const day of days) {
    // Jam ke-1: 07:00-07:45
    timeSlots.push({
      template_id: scheduleTemplate.id,
      day,
      period: 1,
      start_time: '07:00',
      end_time: '07:45',
      duration: 45,
      slot_type: 'belajar' as const
    });

    // Jam ke-2: 07:45-08:30
    timeSlots.push({
      template_id: scheduleTemplate.id,
      day,
      period: 2,
      start_time: '07:45',
      end_time: '08:30',
      duration: 45,
      slot_type: 'belajar' as const
    });

    // Istirahat: 08:30-08:45
    timeSlots.push({
      template_id: scheduleTemplate.id,
      day,
      period: 3,
      start_time: '08:30',
      end_time: '08:45',
      duration: 15,
      slot_type: 'istirahat' as const
    });

    // Jam ke-3: 08:45-09:30
    timeSlots.push({
      template_id: scheduleTemplate.id,
      day,
      period: 4,
      start_time: '08:45',
      end_time: '09:30',
      duration: 45,
      slot_type: 'belajar' as const
    });

    // Jam ke-4: 09:30-10:15
    timeSlots.push({
      template_id: scheduleTemplate.id,
      day,
      period: 5,
      start_time: '09:30',
      end_time: '10:15',
      duration: 45,
      slot_type: 'belajar' as const
    });

    // Special Friday schedule
    if (day === 'Jumat') {
      // Shalat Jumat: 10:15-12:00
      timeSlots.push({
        template_id: scheduleTemplate.id,
        day,
        period: 6,
        start_time: '10:15',
        end_time: '12:00',
        duration: 105,
        slot_type: 'shalat_dzuhur' as const
      });
    } else {
      // Istirahat: 10:15-10:30
      timeSlots.push({
        template_id: scheduleTemplate.id,
        day,
        period: 6,
        start_time: '10:15',
        end_time: '10:30',
        duration: 15,
        slot_type: 'istirahat' as const
      });

      // Jam ke-5: 10:30-11:15
      timeSlots.push({
        template_id: scheduleTemplate.id,
        day,
        period: 7,
        start_time: '10:30',
        end_time: '11:15',
        duration: 45,
        slot_type: 'belajar' as const
      });

      // Jam ke-6: 11:15-12:00
      timeSlots.push({
        template_id: scheduleTemplate.id,
        day,
        period: 8,
        start_time: '11:15',
        end_time: '12:00',
        duration: 45,
        slot_type: 'belajar' as const
      });
    }
  }

  await db.insert(timeSlotsTable)
    .values(timeSlots)
    .execute();

  // Seed SK template
  await db.insert(skTemplatesTable)
    .values({
      name: 'SK Pembagian Tugas Mengajar',
      content: `KEPUTUSAN KEPALA SEKOLAH
{{school_name}}
NOMOR: {{sk_number}}

TENTANG
PEMBAGIAN TUGAS MENGAJAR TAHUN PELAJARAN {{academic_year}}

KEPALA SEKOLAH {{school_name}},

Menimbang:
a. Bahwa dalam rangka kelancaran proses pembelajaran di {{school_name}};
b. Bahwa perlu ditetapkan pembagian tugas mengajar guru untuk tahun pelajaran {{academic_year}};
c. Bahwa berdasarkan pertimbangan tersebut di atas, perlu ditetapkan Keputusan Kepala Sekolah.

Mengingat:
1. Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;
2. Undang-Undang Nomor 14 Tahun 2005 tentang Guru dan Dosen;
3. Peraturan Pemerintah Nomor 19 Tahun 2005 tentang Standar Nasional Pendidikan;

MEMUTUSKAN:

Menetapkan:
KEPUTUSAN KEPALA SEKOLAH TENTANG PEMBAGIAN TUGAS MENGAJAR TAHUN PELAJARAN {{academic_year}}

KESATU: Guru-guru yang tersebut namanya dalam lampiran keputusan ini diberikan tugas mengajar sesuai dengan mata pelajaran dan kelas yang telah ditentukan.

KEDUA: Guru-guru tersebut wajib melaksanakan tugas dengan penuh tanggung jawab sesuai dengan ketentuan yang berlaku.

KETIGA: Keputusan ini berlaku sejak tanggal ditetapkan.

Ditetapkan di: Jakarta
Pada tanggal: {{date}}

Kepala Sekolah,

{{principal_name}}
NIP. {{principal_nip}}`
    })
    .execute();
}