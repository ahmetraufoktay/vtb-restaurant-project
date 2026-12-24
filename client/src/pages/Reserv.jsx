import { useState, useEffect } from "react";
import { Link } from "react-router";
import WaiterLayout from "../components/WaiterLayout";
import { reserv, getReservs, updateStatus, deleteReservation } from "../api/reservations";

const INITIAL_FORM = {
	customer_name: "",
	customer_phone: "",
	reserv_date: "",
	start_time: "",
	end_time: "",
	people: "2",
};

function Reserv() {
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [form, setForm] = useState(INITIAL_FORM);
	const [formMessage, setFormMessage] = useState("");

	const [reservations, setReservations] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [refreshKey, setRefreshKey] = useState(0);

	const [searchTerm, setSearchTerm] = useState("");
	const [dateFilter, setDateFilter] = useState("");
	const [statusFilter, setStatusFilter] = useState("all");
	const params = new URLSearchParams();

	if (searchTerm.trim())
		params.set("search", searchTerm.trim());

	if (dateFilter)
		params.set("date", dateFilter);

	if (statusFilter !== "all")
		params.set("status", statusFilter);

	function updateForm(e) {
		const { name, value } = e.target;
		setForm((current) => ({ ...current, [name]: value }));
		setFormMessage("");
	}

	async function handleSubmit(e) {
		e.preventDefault();
		setFormMessage("");
		
		try {
			await reserv(form);
			closeAndClearForm();
			setRefreshKey(prev => prev + 1);
		}
		catch (err) {
			setFormMessage(err.message);
		}
	}

	useEffect(() => {
		async function fetchData() {
			try {
				const data = await getReservs(params);
				setReservations(data);
				setError(null);
			}
			catch (err) {
				setError(err.message);
			}
			finally {
				setLoading(false);
			}
		}
		fetchData();
	}, [searchTerm, dateFilter, statusFilter, refreshKey]);

	async function handleStatusChange(reservation) {
		try {
			await updateStatus(reservation);
			setRefreshKey(prev => prev + 1);
		}
		catch (err) {
			setError(err.message);
		}
	}

	async function handleDelete(reservation) {
		if (!window.confirm("Bu rezervasyonu silmek istediğine emin misin?")) {
			return;
		}

		try {
			await deleteReservation(reservation);
			setRefreshKey(prev => prev + 1);
		}
		catch (err) {
			setError(err.message);
		}
	}

	function closeAndClearForm() {
		setIsFormOpen(false);
		setForm(INITIAL_FORM);
		setFormMessage("");
	}

	function closeForm() {
		setIsFormOpen(false);
		setFormMessage("");
	}

	const today = new Date().toLocaleDateString("en-CA", {
		timeZone: "Europe/Istanbul"
	});

	return (
		<WaiterLayout
			headerAction={
				<Link className="panel-link" to="/waiter">
					<span aria-hidden="true">←</span> Garson paneli
				</Link>
			}
		>
		<div className="reserv-page">
			<div className="reserv-heading-row">
			<div>
				<p className="eyebrow">MASA VE MÜŞTERİ İŞLEMLERİ</p>
				<h1>Rezervasyonlar</h1>
			</div>
			<button
				className="primary-button new-reservation-button"
				type="button"
				onClick={() => setIsFormOpen(true)}
			>
				<span aria-hidden="true">+</span> Yeni Rezervasyon
			</button>
			</div>

			<section className="reserv-panel" aria-label="Rezervasyon listesi">
			<div className="reserv-toolbar">
				<label className="search-field">
				<span className="visually-hidden">Rezervasyon ara</span>
				<span className="search-icon" aria-hidden="true">
					⌕
				</span>
				<input type="search" placeholder="Rezervasyon ara..." title="Rezervasyon Arama" onChange={(e) => setSearchTerm(e.target.value)} />
				</label>
				<label className="filter-field">
				<span className="visually-hidden">Tarihe göre filtrele</span>
				<input type="date" aria-label="Tarihe göre filtrele" onChange={(e) => setDateFilter(e.target.value)} />
				</label>
				<label className="filter-field status-filter">
				<span className="visually-hidden">Duruma göre filtrele</span>
				<select aria-label="Duruma göre filtrele" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
					<option value="all">Filtrele</option>
					<option value="Waiting">Bekliyor</option>
					<option value="Dining">Masada</option>
					<option value="Over">Tamamlandı</option>
				</select>
				</label>
			</div>

			<div className="reserv-table-wrap">
				<table className="reserv-table">
				<thead>
					<tr>
					<th>MÜŞTERİ</th>
					<th>MASA</th>
					<th>TARİH VE SAAT</th>
					<th>KİŞİ</th>
					<th>DURUM</th>
					<th aria-label="İşlemler"></th>
					</tr>
				</thead>
				<tbody>
					{loading ? (
						<tr>
							<td className="empty-cell" colSpan="6">
								<div className="empty-state">
									<h2>Yükleniyor...</h2>
								</div>
							</td>
						</tr>
					) : error ? (
						<tr>
							<td className="empty-cell" colSpan="6">
								<div className="empty-state">
									<h2>Bir hata oluştu</h2>
									<p>{error}</p>
									<button
										className="retryButton"
										onClick={() => setRefreshKey(prev => prev + 1)}
										type="button"
									>
										<span>🗘</span> Yeniden dene
									</button>
								</div>
							</td>
						</tr>
					) : (reservations.length === 0 && (statusFilter === 'all' || statusFilter === 'Waiting') && searchTerm === "" && dateFilter === "") ? (
						<tr>
							<td className="empty-cell" colSpan="6">
								<div className="empty-state">
									<div className="empty-state-icon" aria-hidden="true">
										▤
									</div>
									<h2>Henüz rezervasyon yok</h2>
									<button
										className="secondary-button"
										type="button"
										onClick={() => setIsFormOpen(true)}
									>
										İlk rezervasyonu oluştur
									</button>
								</div>
							</td>
						</tr>
					) : (
						reservations.map((reservation) => {
							const date = reservation.reserv_date_display.split("-").reverse().join(".");

							const statusLabels = {
								Waiting: "Bekliyor",
								Dining: "Masada",
								Over: "Tamamlandı",
							};

							return (
								<tr key={`${reservation.table_no}-${reservation.reserv_date}-${reservation.start_time}`}>
									<td>
										<strong>{reservation.customer_name}</strong>
										<br />
										<small>{reservation.customer_phone || "Telefon yok"}</small>
									</td>

									<td>{reservation.table_no.trim()}</td>

									<td>
										{date}
										<br />
										<small>
											{String(reservation.start_time).slice(0, 5)}
											{" - "}
											{String(reservation.end_time).slice(0, 5)}
										</small>
									</td>

									<td>{reservation.people} kişi</td>

									<td>
										{statusLabels[reservation.reserv_status] || reservation.reserv_status}
									</td>

									<td className="action-cell">
										{reservation.reserv_status === "Waiting" ? (
											<div className="action-buttons">

												{reservation.reserv_date_display === today && (
													<button
														className="arrival-button"
														onClick={() => handleStatusChange({
															table_no: reservation.table_no,
															reserv_date: reservation.reserv_date_display,
															start_time: reservation.start_time
														})}
														type="button"
													>
														Müşteri Geldi
													</button>
												)}

												<button
													className="delete-button"
													onClick={() => handleDelete({
														table_no: reservation.table_no,
														reserv_date: reservation.reserv_date_display,
														start_time: reservation.start_time
													})}
													type="button"
												>
													Sil
												</button>

											</div>
										) : (
											<span>—</span>
										)}
									</td>
								</tr>
							);
						})
					)}
				</tbody>
				</table>
			</div>
			</section>
		</div>

		{isFormOpen && (
			<div
			className="modal-backdrop"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) closeForm();
			}}
			>
			<section
				className="reservation-modal"
				role="dialog"
				aria-modal="true"
				aria-labelledby="reservation-modal-title"
			>
				<div className="modal-heading">
				<div>
					<p className="eyebrow">YENİ KAYIT</p>
					<h2 id="reservation-modal-title">Rezervasyon Oluştur</h2>
				</div>
				<button
					className="icon-button"
					type="button"
					aria-label="Pencereyi kapat"
					onClick={closeForm}
				>
					×
				</button>
				</div>

				<form className="reservation-form" onSubmit={handleSubmit}>
				<div className="form-grid">
					<label className="form-field">
					<span>Müşteri adı</span>
					<input
						name="customer_name"
						value={form.customer_name}
						onChange={updateForm}
						placeholder="Ad Soyad"
						maxLength="30"
						required
					/>
					</label>
					<label className="form-field">
					<span>Telefon</span>
					<input
						name="customer_phone"
						type="tel"
						value={form.customer_phone}
						onChange={updateForm}
						placeholder="05XX XXX XX XX"
						maxLength="15"
					/>
					</label>
					<label className="form-field">
					<span>Kişi sayısı</span>
					<input
						name="people"
						type="number"
						min="1"
						value={form.people}
						onChange={updateForm}
						required
					/>
					</label>
					<label className="form-field">
					<span>Rezervasyon tarihi</span>
					<input
						name="reserv_date"
						type="date"
						value={form.reserv_date}
						onChange={updateForm}
						required
					/>
					</label>
					<label className="form-field">
					<span>Başlangıç saati</span>
					<input
						name="start_time"
						type="time"
						value={form.start_time}
						onChange={updateForm}
						required
					/>
					</label>
					<label className="form-field">
					<span>Bitiş saati</span>
					<input
						name="end_time"
						type="time"
						value={form.end_time}
						onChange={updateForm}
						required
					/>
					</label>
				</div>

				{formMessage && (
					<p className="form-notice" role="status">
					{formMessage}
					</p>
				)}

				<div className="modal-actions">
					<button
					className="secondary-button"
					type="button"
					onClick={closeAndClearForm}
					>
					İptal
					</button>
					<button className="primary-button" type="submit">
					Kaydet
					</button>
				</div>
				</form>
			</section>
			</div>
		)}
		</WaiterLayout>
	);
}

export default Reserv;
