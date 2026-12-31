"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { checkPublicNik, getAddressSuggestions, getMajorSuggestions, getPaymentQuote, submitPublicRegistration } from "./actions";

const steps = ["Identitas", "Keluarga & Kontak", "Alamat", "Pendidikan", "Preferensi", "Review", "Pembayaran"];
const sourceOptions = ["Instagram", "WhatsApp", "Facebook", "Teman", "Orang tua", "Sekolah", "Alumni", "Website", "Lainnya"];
const programOptions = [
  { value: "S1", label: "Sarjana (S1)" },
  { value: "S2", label: "Magister (S2)" },
  { value: "S3", label: "Doktor (S3)" },
];
const existingNiks = ["3174010101900001", "3273011201950002"];
type FormState = { [key: string]: string | string[]; majors: string[] };
const initialForm: FormState = { fullName: "", birthPlace: "", birthDate: "", gender: "", fatherName: "", motherName: "", passportNumber: "", nik: "", phone: "", telegram: "", email: "", parentPhone: "", address: "", village: "", rt: "", rw: "", district: "", regency: "", province: "", postalCode: "", school: "", schoolCity: "", schoolProvince: "", schoolMajor: "", programLevel: "", source: "", sourceOther: "", majors: ["", "", ""], message: "" };

function formatBirthDate(value: string) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)));
}

export default function RegistrasiPage() {
  const [step, setStep] = useState(0); const [submitted, setSubmitted] = useState(false); const [submitting, setSubmitting] = useState(false); const [submitError, setSubmitError] = useState("");
  const [nikError, setNikError] = useState(""); const [paymentQuote, setPaymentQuote] = useState<{ baseAmount: number; uniqueCode: number; totalAmount: number } | null>(null); const [paymentProof, setPaymentProof] = useState<File | null>(null); const [paymentError, setPaymentError] = useState(""); const [nikAvailability, setNikAvailability] = useState<string | null>(null); const [nikChecking, setNikChecking] = useState(false);   const [emailError, setEmailError] = useState(""); const [emailTouched, setEmailTouched] = useState(false); const [cities, setCities] = useState<string[]>([]); const [provinces, setProvinces] = useState<string[]>([]); const [majorSuggestions, setMajorSuggestions] = useState<string[]>([]); const [addressSuggestions, setAddressSuggestions] = useState<"city" | "province" | null>(null); const [openMajorSuggestion, setOpenMajorSuggestion] = useState<number | null>(null); const [form, setForm] = useState<FormState>(initialForm);
  const cityBoxRef = useRef<HTMLDivElement>(null);
  const provinceBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    getAddressSuggestions().then((result) => { setCities(result.cities); setProvinces(result.provinces); });
    getMajorSuggestions().then((result) => setMajorSuggestions(result.majors));
  }, []);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (cityBoxRef.current?.contains(target) || provinceBoxRef.current?.contains(target)) return;
      setAddressSuggestions(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAddressSuggestions(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const update = (key: string, value: string, type?: string) => { const normalized = key === "source" ? value : key === "nik" ? value.replace(/\D/g, "").slice(0, 16) : key === "phone" || key === "parentPhone" ? value.replace(/\D/g, "") : type === "email" ? value.trim().toLowerCase() : type === "number" || type === "date" ? value : value.toUpperCase(); setForm((current) => ({ ...current, [key]: normalized, ...(key === "source" ? { sourceOther: "" } : {}) })); if (key === "nik") { setNikError(""); setNikAvailability(null); setNikChecking(false); } if (key === "email" && emailTouched) setEmailError(normalized && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? "Masukkan alamat email yang valid, contoh: nama@email.com." : ""); };
  const updateMajor = (index: number, value: string) => setForm((current) => ({ ...current, majors: current.majors.map((major, i) => i === index ? value : major) }));
  const isDuplicateNik = existingNiks.includes(String(form.nik).trim());
  const isNikComplete = String(form.nik).length === 16;
  useEffect(() => {
    if (!isNikComplete) return;
    let cancelled = false;
    checkPublicNik(String(form.nik)).then((result) => {
      if (cancelled) return;
      setNikChecking(false);
      if (result.available) { setNikError(""); setNikAvailability("NIK dapat digunakan untuk registrasi."); }
      else { setNikAvailability(null); setNikError(result.message); }
    });
    return () => { cancelled = true; };
  }, [form.nik, isNikComplete]);
  const validateStep = () => { if (step === 0) return Boolean(form.fullName && form.birthPlace && form.birthDate && form.gender && isNikComplete); if (step === 1) return Boolean(form.fatherName && form.motherName && form.phone && form.email && form.parentPhone); if (step === 2) return Boolean(form.address && form.village && form.district && form.regency && form.province); if (step === 3) return Boolean(form.school && form.schoolCity && form.schoolProvince && form.schoolMajor); if (step === 4) return Boolean(form.programLevel && form.majors[0] && form.majors[1] && form.majors[2] && form.source && (!["Teman", "Sekolah", "Lainnya"].includes(String(form.source)) || form.sourceOther)); return true; };
  const next = async () => {
    if (step === 0 && !isNikComplete) { setNikError("NIK harus terdiri dari 16 digit angka."); return; }
    if (step === 0 && isDuplicateNik) { setNikError("NIK sudah terdaftar. Gunakan NIK yang berbeda atau hubungi admin."); return; }
    if (step === 0) {
      setNikChecking(true);
      const result = await checkPublicNik(String(form.nik));
      setNikChecking(false);
      if (!result.available) { setNikError(result.message); return; }
    }
    if (step === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email))) { setEmailError("Masukkan alamat email yang valid, contoh: nama@email.com."); return; }
    if (validateStep()) setStep((value) => value + 1);
  };
  const submit = async () => { if (!paymentProof) { setPaymentError("Bukti pembayaran wajib diunggah."); return; } setSubmitting(true); setSubmitError(""); const bytes = new Uint8Array(await paymentProof.arrayBuffer()); let binary = ""; bytes.forEach((byte) => { binary += String.fromCharCode(byte); }); const result = await submitPublicRegistration(form, { name: paymentProof.name, type: paymentProof.type, size: paymentProof.size, data: btoa(binary) }); setSubmitting(false); if (!result.ok) { setSubmitError(result.message); return; } setSubmitted(true); };
  const openPayment = async () => { const result = await getPaymentQuote(); if (result.ok) { setPaymentQuote(result); setStep(6); } else setSubmitError(result.message); };
  if (submitted) return <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50"><CheckCircle2 className="h-8 w-8 text-success-600" /></div><h1 className="mt-6 text-2xl font-bold text-foreground">Registrasi berhasil dikirim</h1><p className="mt-3 leading-7 text-muted">Terima kasih, {form.fullName}. Tim Mumtaza Center akan menghubungi melalui WhatsApp atau email dalam 1–2 hari kerja.</p><Link href="/" className="mt-8 inline-flex h-10 items-center rounded-lg bg-primary-700 px-5 text-sm font-medium text-white hover:bg-primary-800">Kembali ke Beranda</Link></div>;
  const textInput = (key: string, label: string, placeholder: string, required = true, type = "text") => <Input label={label} required={required} type={type} value={typeof form[key] === "string" ? form[key] : ""} onChange={(event) => update(key, event.target.value, type)} maxLength={key === "nik" ? 16 : undefined} inputMode={key === "nik" ? "numeric" : undefined} placeholder={placeholder} error={key === "nik" ? nikError : undefined} helperText={key === "nik" ? nikAvailability ?? (nikChecking ? "Memeriksa ketersediaan NIK..." : undefined) : undefined} />;
  const filteredCities = cities.filter((city) => city.toLowerCase().includes(String(form.regency).toLowerCase()));
  const filteredProvinces = provinces.filter((province) => province.toLowerCase().includes(String(form.province).toLowerCase()));
  const filteredMajors = majorSuggestions.filter((major) => major.toLowerCase().includes(String(form.majors[openMajorSuggestion ?? 0] ?? "").toLowerCase()));
  const majorInput = (index: number) => (
    <div className="space-y-1.5">
      <label htmlFor={`pilihan-${index + 1}`} className="block text-sm font-medium text-foreground">Pilihan {index + 1}</label>
      <div className="relative">
        <Input
          id={`pilihan-${index + 1}`}
          value={form.majors[index]}
          onFocus={() => setOpenMajorSuggestion(index)}
          onChange={(event) => { updateMajor(index, event.target.value.toUpperCase()); setOpenMajorSuggestion(index); }}
          placeholder="KETIK ATAU PILIH JURUSAN"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={openMajorSuggestion === index}
          aria-controls={`pilihan-${index + 1}-options`}
        />
        {openMajorSuggestion === index && filteredMajors.length > 0 && (
          <div id={`pilihan-${index + 1}-options`} role="listbox" className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-dropdown">
            {filteredMajors.map((major) => (
              <button type="button" role="option" aria-selected={false} key={major} onMouseDown={(event) => event.preventDefault()} onClick={() => { updateMajor(index, major); setOpenMajorSuggestion(null); }} className="block w-full rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-background-alt">{major}</button>
            ))}
          </div>
        )}
      </div>
      <p className="text-xs text-muted">Pilih dari sugesti atau ketik jurusan secara manual.</p>
    </div>
  );
  const reviewSections = [
    { title: "Identitas", items: [["Nama lengkap sesuai paspor", form.fullName], ["Tempat lahir sesuai paspor", form.birthPlace], ["Tanggal lahir", formatBirthDate(String(form.birthDate))], ["Jenis kelamin", form.gender], ["Nomor paspor", form.passportNumber], ["NIK KTP", form.nik]] },
    { title: "Keluarga & Kontak", items: [["Nama ayah", form.fatherName], ["Nama ibu", form.motherName], ["WhatsApp", form.phone], ["Username Telegram", form.telegram], ["Email aktif", form.email], ["Telepon orang tua", form.parentPhone]] },
    { title: "Alamat", items: [["Alamat lengkap", form.address], ["Kelurahan / Desa", form.village], ["RT", form.rt], ["RW", form.rw], ["Kecamatan", form.district], ["Kota / Kabupaten", form.regency], ["Provinsi", form.province], ["Kode pos", form.postalCode]] },
    { title: "Pendidikan", items: [["Asal sekolah", form.school], ["Kota asal sekolah", form.schoolCity], ["Provinsi asal sekolah", form.schoolProvince], ["Jurusan", form.schoolMajor]] },
    { title: "Preferensi", items: [["Program yang diikuti", programOptions.find((option) => option.value === form.programLevel)?.label ?? form.programLevel], ["Pilihan jurusan 1", form.majors[0]], ["Pilihan jurusan 2", form.majors[1]], ["Pilihan jurusan 3", form.majors[2]], ["Mengetahui Mumtaza Turkiye dari", form.source === "Lainnya" ? form.sourceOther : ["Teman", "Sekolah"].includes(String(form.source)) && form.sourceOther ? `${form.source} (${form.sourceOther})` : form.source]] },
  ];
  return <div className="mx-auto max-w-3xl px-5 py-12 lg:px-8 lg:py-16"><div className="text-center"><p className="text-sm font-semibold text-primary-700">Mulai perjalananmu</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Registrasi Peserta</h1><p className="mt-2 text-sm text-muted">Lengkapi data sesuai dokumen resmi. Semua kolom teks otomatis menjadi kapital.</p></div><div className="mt-10 flex items-start justify-between gap-1 overflow-x-auto pb-2">{steps.map((label, index) => <div key={label} className="relative z-10 flex min-w-[4.5rem] flex-col items-center gap-2 bg-background px-1"><div className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold", index < step ? "border-primary-700 bg-primary-700 text-white" : index === step ? "border-primary-700 bg-primary-50 text-primary-700" : "border-border bg-background text-muted")}>{index < step ? <Check className="h-4 w-4" /> : index + 1}</div><span className={cn("text-center text-[10px] sm:text-xs", index === step ? "font-semibold text-primary-700" : "text-muted")}>{label}</span></div>)}</div><div className="mt-8 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-8"><div className="space-y-5">{step === 0 && <><h2 className="text-lg font-semibold">Identitas sesuai paspor</h2>{textInput("fullName", "Nama lengkap", "NAMA LENGKAP")}{textInput("birthPlace", "Tempat lahir", "KOTA TEMPAT LAHIR")}{textInput("birthDate", "Tanggal lahir", "", true, "date")}<Select label="Jenis kelamin" required options={[{ value: "LAKI-LAKI", label: "Laki-laki" }, { value: "PEREMPUAN", label: "Perempuan" }]} value={String(form.gender)} onChange={(value) => update("gender", value)} placeholder="Pilih jenis kelamin" />{textInput("passportNumber", "Nomor paspor", "NOMOR PASPOR", false)}{textInput("nik", "NIK KTP", "16 DIGIT NIK")}</>}{step === 1 && <><h2 className="text-lg font-semibold">Keluarga dan kontak</h2>{textInput("fatherName", "Nama ayah", "NAMA AYAH")}{textInput("motherName", "Nama ibu", "NAMA IBU")}{textInput("phone", "Nomor telepon (WhatsApp)", "08XXXXXXXXXX")}{textInput("telegram", "Username Telegram", "@USERNAME", false)}{<Input label="Alamat email aktif" required type="email" value={String(form.email)} onChange={(event) => update("email", event.target.value, "email")} onBlur={() => { setEmailTouched(true); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email))) setEmailError("Masukkan alamat email yang valid, contoh: nama@email.com."); }} placeholder="nama@email.com" error={emailTouched ? emailError : undefined} />}{textInput("parentPhone", "Nomor telepon orang tua", "08XXXXXXXXXX")}</>}{step === 2 && <><h2 className="text-lg font-semibold">Alamat tinggal sekarang</h2>{textInput("address", "Alamat lengkap tinggal sekarang", "NAMA JALAN, NOMOR RUMAH")}{textInput("village", "Kelurahan / Desa", "NAMA KELURAHAN ATAU DESA")}<div className="grid gap-5 sm:grid-cols-2">{textInput("rt", "RT", "001", false)}{textInput("rw", "RW", "002", false)}</div>{textInput("district", "Kecamatan", "NAMA KECAMATAN")}<div ref={cityBoxRef} className="space-y-1.5"><Input label="Kota / Kabupaten" required value={String(form.regency)} onFocus={() => setAddressSuggestions("city")} onChange={(event) => { update("regency", event.target.value); setAddressSuggestions("city"); }} placeholder="NAMA KOTA ATAU KABUPATEN" />{addressSuggestions === "city" && filteredCities.length > 0 && <div className="relative"><div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-dropdown">{filteredCities.map((city) => <button type="button" key={city} onMouseDown={(event) => event.preventDefault()} onClick={() => { update("regency", city); setAddressSuggestions(null); }} className="block w-full rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-background-alt">{city}</button>)}</div></div>}</div><div ref={provinceBoxRef} className="space-y-1.5"><Input label="Provinsi" required value={String(form.province)} onFocus={() => setAddressSuggestions("province")} onChange={(event) => { update("province", event.target.value); setAddressSuggestions("province"); }} placeholder="NAMA PROVINSI" />{addressSuggestions === "province" && filteredProvinces.length > 0 && <div className="relative"><div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-dropdown">{filteredProvinces.map((province) => <button type="button" key={province} onMouseDown={(event) => event.preventDefault()} onClick={() => { update("province", province); setAddressSuggestions(null); }} className="block w-full rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-background-alt">{province}</button>)}</div></div>}</div>{textInput("postalCode", "Kode pos", "12345", false)}</>}{step === 3 && <><h2 className="text-lg font-semibold">Pendidikan terakhir</h2><p className="text-sm text-muted">Tuliskan asal sekolah formal, bukan nama pondok.</p>{textInput("school", "Asal sekolah (bukan nama pondok)", "NAMA SEKOLAH")}{textInput("schoolCity", "Kota asal sekolah (Kab/Kota)", "NAMA KOTA")}{textInput("schoolProvince", "Provinsi asal sekolah", "NAMA PROVINSI")}{textInput("schoolMajor", "Jurusan", "NAMA JURUSAN")}</>}{step === 4 && <><h2 className="text-lg font-semibold">Preferensi</h2><Select label="Program yang Diikuti" required options={programOptions} value={String(form.programLevel)} onChange={(value) => update("programLevel", value)} placeholder="Pilih program" /><h3 className="pt-2 text-base font-semibold">Preferensi jurusan</h3>{form.majors.map((_, index) => <div key={index}>{majorInput(index)}</div>)}<Select label="Mengetahui Mumtaza Turkiye dari" required options={sourceOptions.map((item) => ({ value: item, label: item }))} value={String(form.source)} onChange={(value) => update("source", value)} placeholder="Pilih sumber informasi" />{form.source === "Teman" && textInput("sourceOther", "Nama teman", "TULIS NAMA TEMAN")}{form.source === "Sekolah" && textInput("sourceOther", "Nama sekolah", "TULIS NAMA SEKOLAH")}{form.source === "Lainnya" && textInput("sourceOther", "Sumber informasi lainnya", "TULIS SUMBER INFORMASI")}</>}{step === 5 && <><h2 className="text-lg font-semibold">Periksa data kamu</h2><p className="text-sm text-muted">NIK digunakan sebagai identitas unik untuk mencegah pendaftaran ganda.</p><div className="space-y-4">{reviewSections.map((section) => <section key={section.title} className="overflow-hidden rounded-xl border border-border"><h3 className="border-b border-border bg-background-alt px-4 py-3 text-sm font-semibold text-foreground">{section.title}</h3><div className="divide-y divide-border">{section.items.map(([label, value]) => <div key={String(label)} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4"><span className="text-muted">{label}</span><span className="break-words font-medium text-foreground sm:max-w-[65%] sm:text-right">{String(value || "—")}</span></div>)}</div></section>)}</div><p className="text-xs leading-5 text-muted">Dengan mengirim formulir, kamu menyetujui tim Mumtaza Center menghubungi untuk keperluan konsultasi pendaftaran.</p>{submitError && <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">{submitError}</p>}</>}{step === 6 && <><h2 className="text-lg font-semibold">Lanjut ke pembayaran</h2><p className="text-sm text-muted">Selesaikan pembayaran sesuai nominal unik berikut, lalu unggah bukti pembayarannya.</p>{paymentQuote && <div className="space-y-3 rounded-xl border border-border bg-background-alt p-4 text-sm"><div className="flex justify-between"><span className="text-muted">Nama peserta</span><span className="font-medium">{String(form.fullName)}</span></div><div className="flex justify-between"><span className="text-muted">Biaya pendaftaran</span><span>Rp {paymentQuote.baseAmount.toLocaleString("id-ID")}</span></div><div className="flex justify-between"><span className="text-muted">Kode unik</span><span>{paymentQuote.uniqueCode}</span></div><div className="flex justify-between border-t border-border pt-3 font-semibold"><span>Total pembayaran</span><span className="text-lg font-bold text-primary-700 sm:text-xl">Rp {paymentQuote.totalAmount.toLocaleString("id-ID")}</span></div><div className="border-t border-border pt-3"><p className="font-medium">Transfer ke BSI</p><p>Yayasan Mumtaza Bakti Mulya</p><p className="font-semibold tracking-wide">7125563397</p></div></div>}<label className="block text-sm font-medium">Bukti pembayaran<span className="text-danger-600"> *</span><input type="file" accept="application/pdf,image/jpeg,image/png" className="mt-2 block w-full rounded-lg border border-border p-2 text-sm" onChange={(event) => { const file = event.target.files?.[0] ?? null; setPaymentProof(file); setPaymentError(""); }} /></label>{paymentProof && <p className="text-sm text-muted">File: {paymentProof.name}</p>}{paymentError && <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">{paymentError}</p>}{submitError && <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">{submitError}</p>}</>}</div><div className="mt-8 flex items-center justify-between border-t border-border pt-5"><Button variant="ghost" disabled={step === 0} onClick={() => setStep((value) => value - 1)}><ArrowLeft className="h-4 w-4" />Kembali</Button>{step < 5 ? <Button disabled={!validateStep() || nikChecking} onClick={next}>{nikChecking ? "Memeriksa NIK..." : <>Lanjut <ArrowRight className="h-4 w-4" /></>}</Button> : step === 5 ? <Button disabled={!validateStep()} onClick={openPayment}>Lanjut ke pembayaran <ArrowRight className="h-4 w-4" /></Button> : <Button disabled={submitting} onClick={submit}>{submitting ? "Mengirim..." : <><Check className="h-4 w-4" />Kirim pendaftaran</>}</Button>}</div></div><p className="mt-6 text-center text-xs text-muted">Sudah memiliki akun? <Link href="/login/peserta" className="font-medium text-primary-700 hover:underline">Masuk ke portal</Link></p></div>;
}
