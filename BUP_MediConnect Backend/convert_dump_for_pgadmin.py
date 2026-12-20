input_file = r'f:\BUP_MediConnect Project\Project\BUP_MediConnect Backend\bupmediconnect.sql'
output_file = r'f:\BUP_MediConnect Project\Project\BUP_MediConnect Backend\bupmediconnect_pgadmin.sql'

with open(input_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

out = []
in_copy = False
copy_prefix = ''
copy_rows = []

# List of tables in bupmediconnect.sql to cleanly drop if they already exist
tables_to_drop = [
    'apparatus_inventory',
    'appointments',
    'daily_patient_statistics',
    'daily_patient_stats',
    'doctors',
    'duty_roster',
    'emergency_contacts',
    'medical_assistants',
    'medicine_inventory',
    'monthly_patient_statistics',
    'monthly_patient_stats',
    'staff_roster',
    'users'
]

out.append('-- =============================================================================\n')
out.append('-- Drop existing tables if they already exist to prevent "relation already exists" error\n')
out.append('-- =============================================================================\n')
for t in tables_to_drop:
    out.append(f'DROP TABLE IF EXISTS public.{t} CASCADE;\n')
out.append('\n')

for line in lines:
    stripped = line.strip()
    if stripped.startswith(r'\restrict') or stripped.startswith(r'\unrestrict'):
        out.append(f'-- {line}')
        continue
    if stripped.startswith('COPY ') and 'FROM stdin;' in stripped:
        in_copy = True
        prefix = stripped.replace('FROM stdin;', '').strip()
        copy_prefix = prefix.replace('COPY ', 'INSERT INTO ', 1)
        copy_rows = []
        continue
    if in_copy:
        if stripped == r'\.':
            in_copy = False
            if copy_rows:
                for r in copy_rows:
                    vals = r.split('\t')
                    formatted_vals = []
                    for v in vals:
                        if v == r'\N':
                            formatted_vals.append('NULL')
                        else:
                            escaped = v.replace("'", "''")
                            formatted_vals.append(f"'{escaped}'")
                    out.append(f"{copy_prefix} VALUES ({', '.join(formatted_vals)});\n")
            continue
        else:
            copy_rows.append(line.rstrip('\r\n'))
            continue
    out.append(line)

with open(output_file, 'w', encoding='utf-8') as f:
    f.writelines(out)

print(f"Successfully generated clean {output_file} with DROP TABLE IF EXISTS CASCADE.")
