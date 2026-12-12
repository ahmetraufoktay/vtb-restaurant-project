#  Restoran Masa ve Sipariş Yönetim Sistemi (TableFlow)
### 2026-2027 Güz Dönemi Veritabanı Yönetimi Dersi Projesi

### Grup Üyeleri

- [Ahmet Rauf OKTAY](https://github.com/ahmetraufoktay)
- [Fatih Eren SÖZEN](https://github.com/fatiheren26)
- [İsmail ORHAN](https://github.com/ismail9oris38)
- [Yahya Semih KOÇAK](https://github.com/YahyaSemihKocak)

### Klasörler

- `client/`: React (Vite) ile yazılan arayüz. Sayfalar `src/pages`, stiller `src/styles` içinde.
- `server/`: Express ile yazılan API. Endpointler `src/index.js`, veritabanı bağlantısı `src/db.js` içinde.
- `db/`: PostgreSQL tabloları ve örnek kullanıcı (`schema.sql`).

### Kurulum

Bilgisayarda Node.js (22 veya üzeri) ve PostgreSQL kurulu olmalı.

1. Projeyi indirin:

```bash
git clone https://github.com/ahmetraufoktay/vtb-restaurant-project.git
cd vtb-restaurant-project
```

2. Paketleri kurun:

```bash
npm install
npm --prefix client install
npm --prefix server install
npm --prefix server install bcrypt
```

3. Veritabanını oluşturup tabloları yükleyin:

```bash
createdb -h localhost -U postgres tableflow
psql -h localhost -U postgres -d tableflow -f db/schema.sql
```

`schema.sql` tekrar çalıştırılırsa `users` tablosu silinip baştan oluşturulur.

4. `server/.env` dosyasındaki bilgileri kendi PostgreSQL kullanıcı adı ve şifrenize göre düzenleyin:

```
DATABASE_URL=postgres://postgres:sifreniz@localhost:5432/tableflow
PORT=3000
```

5. Ana klasörde projeyi başlatın:

```bash
npm run dev
```

Arayüz http://localhost:5173, API http://localhost:3000 adresinde açılır. Örnek kullanıcıyla giriş yapmak için kullanıcı adı `rauf`, şifre `1234`.
