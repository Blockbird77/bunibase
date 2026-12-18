import { useState, useEffect } from "react";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api";

const MONTHS = [
  { value: "0", label: "January"},
  { value: "1", label: "February"},
  { value: "2", label: "March"},
  { value: "3", label: "April"},
  { value: "4", label: "May"},
  { value: "5", label: "June"},
  { value: "6", label: "July"},
  { value: "7", label: "August"},
  { value: "8", label: "September"},
  { value: "9", label: "October"},
  { value: "10", label: "November"},
  { value: "11", label: "December"},
];

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [inputs, setInputs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activities, setActivities] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [selectedMonth,setSelectedMonth] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");

  const [inputForm, setInputForm] = useState({
    name: "",
    category: "Fertilizer",
    quantity_in_stock: "",
    unit: "kg",
    unit_cost: "",
  });

  const [expenseForm, setExpenseForm] = useState({
    title: "",
    category: "Other",
    amount: "",
    notes: "",
  });

  const [activityForm, setActivityForm] = useState({
    activity_type: "Tree Planting",
    input_used: "",
    quantity_used: "",
    notes: "",
  });

  const [payrollForm, setPayrollForm] = useState({
    labourer_name: "",
    kilos_picked: "",
    rate_per_kg: "",
    is_paid: false,
  });

  const fetchAllData = async () => {
    try {
      const [inRes, exRes, acRes, paRes] = await Promise.all([
        axios.get(`${API_BASE}/inputs/`),
        axios.get(`${API_BASE}/expenses/`),
        axios.get(`${API_BASE}/activities/`),
        axios.get(`${API_BASE}/payroll/`),
      ]);
      setInputs(inRes.data);
      setExpenses(exRes.data);
      setActivities(acRes.data);
      setPayrolls(paRes.data);
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleAddInput = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/inputs/`, inputForm);
    setInputForm({ name: "", category: "Fertilizer", quantity_in_stock: "", unit: "kg", unit_cost: ""});
    fetchAllData();
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/expenses/`, expenseForm);
    setExpenseForm({ title: "", category: "Other", amount: "", notes: ""});
    fetchAllData();
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    const payload = {
      ...activityForm,
      input_used: activityForm.input_used || null,
      quantity_used: activityForm.quantity_used || 0,
    };
    await axios.post(`${API_BASE}/activities/`, payload);
    setActivityForm({ activity_type: "Tree Planting", input_used: "", quantity_used: "", notes: ""});
    fetchAllData();
  };

  const handleAddPayroll = async (e) => {
    e.preventDefault();
    await axios.post(`${API_BASE}/payroll/`, payrollForm);
    setPayrollForm({ labourer_name: "", kilos_picked: "", rate_per_kg: "", is_paid:false });
    fetchAllData();
  };

  const togglePaidStatus = async (item) => {
    const isConfirmed = window.confirm(
      "Confirm making this wage as Paid?\n\nOnce confirmed, this payout is permanently locked and cannot be undone."
    );

    if (!isConfirmed) return;
    
    await axios.patch(`${API_BASE}/payroll/${item.id}/`, { is_paid: !item.is_paid });
    fetchAllData();
  };

  const handleDelete = async (endpoint, id) => {
    const isConfirmed = window.confirm(
      "Are you sure you want to delete this Dashboard record?\n\nNote: This updates your Dashboard totals immediately while leaving the original field logs intact for audit tracking."
    );

    if (!isConfirmed) return;
    
    await axios.delete(`${API_BASE}/${endpoint}/${id}/`);
    fetchAllData();
  };

  const getYearStr = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? String(dateStr).slice(0, 4) : String(d.getFullYear());
  };
  
  const getMonthIndexStr = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? String(parseInt(String(dateStr).slice(5, 7), 10) -1)
      : String(d.getMonth());
  };

  const availableYears = Array.from(
    new Set(
      [
       String(new Date().getFullYear()),
        ...expenses.map((e) => getYearStr(e.date)),
        ...inputs.map((i) => getYearStr(i.created_at)),
        ...activities.map((a) => getYearStr(a.date)),
        ...payrolls.map((p) => getYearStr(p.date)),
      ].filter((yr) => /^\d{4}$/.test(yr))
    )
  ).sort((a, b) => b - a);

  const matchesPeriod = (dateStr) => {
    if (!dateStr) return true;
    const monthMatch = 
      selectedMonth === "all" || getMonthIndexStr(dateStr) === selectedMonth;
    const yearMatch =
      selectedYear === "all" || getYearStr(dateStr) === selectedYear;
    return monthMatch && yearMatch;
  };

  const activeExpenses = expenses.filter((ex) => !ex.is_deleted && matchesPeriod(ex.date));
  const originalExpenses = expenses.filter((ex) => matchesPeriod(ex.date));
  const filteredInputs = inputs.filter((inp) => !inp.is_deleted && matchesPeriod(inp.created_at));
  const originalInputs = inputs.filter((inp) => matchesPeriod(inp.created_at));
  const filteredActivities = activities.filter((act) => matchesPeriod(act.date));
  const filteredPayrolls = payrolls.filter((pay) => matchesPeriod(pay.date));

  const totalExpenses = activeExpenses.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
  const totalKilos = filteredPayrolls.reduce((sum,item) => sum + parseFloat(item.kilos_picked || 0), 0);
  const totalPayroll = filteredPayrolls.reduce((sum,item) => sum + parseFloat(item.total_payout || 0), 0);
  const liveCalcPreview = 
    (parseFloat(payrollForm.kilos_picked) || 0) * (parseFloat(payrollForm.rate_per_kg) ||0); 
  
  return (
    <div className="min-vh-100 bg-light">
      <nav className="navbar navbar-dark bg-success shadow-sm mb-4">
        <div className="container">
          <span className="navbar-brand fw-bold fs-4">🌱 BuniBase Farm Manager</span>
          <div className="d-flex gap-2 flex-wrap">
            {[
              { key: "dashboard", label: "Dashboard & Expenses" },
              { key: "inputs", label: "Farm Inputs" },
              { key: "activities", label: "Activity Logs" },
              { key: "payroll", label: "Harvest-to-Payroll" },
              { key: "originals", label: "🔒 Original Entries"},
            ].map((tab) => (
              <button
                key={tab.key}
                className={`btn btn-sm ${activeTab === tab.key ? "btn-light text-success fw-bold" : "btn-outline-light"}`}
                onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="container pb-5">
        <div className="row g-3 mb-4">
        <div className="card border-0 shadow-sm bg-white mb-4">
          <div className="card-body py-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="fw-bold text-muted small text-uppercase">
              📅 Filter Records & Totals by Period:
            </span>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <select className="form-select form-select-sm w-auto" value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}>
                  <option value="all">All Months</option>
                  {MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <select name="form-select form-select-sm w-auto" value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}>
                    <option value="all">All Year</option>
                    {availableYears.map((yr) => (
                      <option key={yr}value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>

                  {(selectedMonth !== "all" || selectedYear !== "all") && (
                    <button type="button" className="btn btn-sm btn-outline-secondary" 
                      onClick={() => {
                        setSelectedMonth("all");
                        setSelectedYear("all");
                      }}>
                      Reset
                    </button>
                  )}
            </div>
          </div>
        </div>
          <div className="col-md-4">
            <div className="card border-0 shadow-sm bg-white ">
              <div className="card-body">
                <small className="text-muted text-uppercase fw-bold">Total Farm Expenses</small>
                <h3 className="text-danger fw-bold- mt-1">KES {totalExpenses.toLocaleString()}</h3>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card-border-0 shadow-sm bg-white">
              <div className="card-body">
                <small className="text-muted- text-uppercase fw-bold">Total Harvested</small>
                <h3 className="text-success fw-bold mt-1">{totalKilos.toLocaleString()} kg</h3>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card-border-0 shadow-sm bg-white">
              <div className="card-body">
                <small className="text-muted text-uppercase fw-bold">Labour Payroll</small>
                <h3 className="text-success fw-bold mt-1">KES {totalPayroll.toLocaleString()}</h3>
              </div>
            </div>
          </div>
        </div>

        {activeTab === "dashboard" && (
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Log Financial Expense</div>
                <div className="card-body">
                  <form onSubmit={handleAddExpense}>
                    <div className="mb-2">
                      <label className="form-label">Expense Title</label>
                      <input type="text" className="form-control" required placeholder="e.g., Pruning shears"
                        value={expenseForm.title} onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value})} />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Category</label>
                      <select className="form-select" value={expenseForm.category} 
                        onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
                        <option>Input Purchase</option>
                        <option>Labour</option>
                        <option>Equipment</option>
                        <option>Transport</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Amount (KES)</label>
                      <input type="number" step="0.01" className="form-control" required 
                        value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value})}/>
                    </div>
                    <button className="btn btn-success w-100">Save Expense</button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-md-8">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Expense Ledger (Auto-includes Input Purchases)</div>
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Amount (KES)</th>
                        <th>Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeExpenses.map((ex) => (
                        <tr key={ex.id}>
                          <td>{new Date(ex.date).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td>{ex.title}</td>
                          <td><span className="badge bg-secondary">{ex.category}</span></td>
                          <td className="fw-bold">KES {parseFloat(ex.amount).toLocaleString()}</td>
                          <td>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete("expenses", ex.id)}>x</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "inputs" && (
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Record Input Purchase</div>
                <div className="card-body">
                  <form onSubmit={handleAddInput}>
                    <div className="mb-2">
                      <label className="form-label">Input Name</label>
                      <input type="text" className="form-control" required placeholder="e.g., CAN Fertilizer" 
                        value={inputForm.name} onChange={(e) => setInputForm({ ...inputForm, name: e.target.value})}/>
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Category</label>
                      <select className="form-select" value={inputForm.category}
                        onChange={(e) => setInputForm({ ...inputForm, category: e.target.value})}>
                          <option>Fertilizer</option>
                          <option>Pesticide</option>
                          <option>Seeds/Seedlings</option>
                          <option>Other</option>
                        </select>
                    </div>
                    <div className="row g-2 mb-2">
                      <div className="col-7">
                        <label className="form-label">Quantity</label>
                        <input type="number" step="0.01" className="form-control" required 
                          value={inputForm.quantity_in_stock} onChange={(e) => setInputForm({ ...inputForm, quantity_in_stock: e.target.value})}/>
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Cost per Unit (KES)</label>
                      <input type="number" step="0.01" className="form-control" required
                        value={inputForm.unit_cost} onChange={(e) => setInputForm({ ...inputForm, unit_cost: e.target.value })} />
                    </div>
                    <button className="btn btn-success w-100">Add Stock & Log Expense</button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-md-8">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Current Farm Input Inventory</div>
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date Logged</th>
                        <th>Input</th>
                        <th>Category</th>
                        <th>Remaining Stock</th>
                        <th>Unit Cost</th>
                        <th>Void</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInputs.map((inp) => (
                        <tr key={inp.id}>
                          <td className="fw-bold">{inp.name}</td>
                          <td>{inp.unit}</td>
                          <td>
                            <span className={`badge ${parseFloat(inp.quantity_in_stock) < 5 ? "bg-danger" : "bg-success"}`}>
                              {inp.quantity_in_stock} {inp.unit}
                            </span>
                          </td>
                          <td>KES {parseFloat(inp.unit_cost).toLocaleString()}</td>
                          <td>
                            <button type="button" className="btn btn-sm btn-outline-danger" title="Void mistaken stock entry" onClick={() => handleDelete("inputs", inp.id)}>Void</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )} 

        {activeTab === "activities" && (
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Log Farm Activity</div>
                <div className="card-body">
                  <form onSubmit={handleAddActivity}>
                    <div className="mb-2">
                      <label className="form-label">Activity Type</label>
                      <select className="form-select" value={activityForm.activity_type} onChange={(e) => setActivityForm({ ...activityForm, activity_type: e.target.value})}>
                        <option>Tree Planting</option>
                        <option>Pruning</option>
                        <option>Harvesting</option>
                        <option>Spraying</option>
                        <option>Fertilizer Application</option>
                        <option>Weeding</option>
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Input Used (Auto-deducts stock)</label>
                      <select className="form-select" value={activityForm.input_used} onChange={(e) => setActivityForm({ ...activityForm, input_used: e.target.value})}>
                        <option value="">-- None --</option>
                        {inputs
                          .filter((inp) => !inp.is_deleted)
                          .map((inp) => (
                           <option key={inp.id} value={inp.id}>
                             {inp.name} ({inp.quantity_in_stock} {inp.unit} left)
                           </option>
                        ))}
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Quantity Used</label>
                      <input type="number" step="0.01" className="form-control" placeholder="0"
                        value={activityForm.quantity_used} onChange={(e) => setActivityForm({ ...activityForm, quantity_used: e.target.value})} />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Notes / Plot Details</label>
                      <input type="text" className="form-control" placeholder="e.g., Block B coffee trees" 
                        value={activityForm.notes} onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value})} />
                    </div>
                    <button className="btn btn-success w-100">Log Activity</button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-md-8">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Farm Operations History</div>
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Activity</th>
                        <th>Input Used</th>
                        <th>Qty Used</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredActivities.map((act) => (
                        <tr key={act.id}>
                          <td>{new Date(act.date).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td className="fw-bold">{act.activity_type}</td>
                          <td>{act.input_name || "-"}</td>
                          <td>{act.quantity_used > 0 ? act.quantity_used : "-"}</td>
                          <td>{act.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "payroll" && (
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Harvest-to-Payroll Calculator</div>
                <div className="card-body">
                  <form onSubmit={handleAddPayroll}>
                    <div className="mb-2">
                      <label className="form-label">Labourer Name</label>
                      <input type="text" className="form-control" required placeholder="e.g., Juma Kamau"
                        value={payrollForm.labourer_name} onChange={(e) => setPayrollForm({ ...payrollForm, labourer_name: e.target.value})} />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Kilos Picked (kg)</label>
                      <input type="number" step="0.01" className="form-control" required placeholder="e.g., 45.5" 
                        value={payrollForm.kilos_picked} onChange={(e) => setPayrollForm({ ...payrollForm, kilos_picked: e.target.value})} />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Rate per Kilo</label>
                      <input type="number" step="0.01" className="form-control" required placeholder="e.g., 15"
                        value={payrollForm.rate_per_kg} onChange={(e) => setPayrollForm({ ...payrollForm, rate_per_kg: e.target.value})} />
                    </div>
                    <div className="alert alert-success py-2 text-centre mb-3">
                      <small className="d-block text-muted">Calculated Wage Payout</small>
                      <strong className="fs-4">KES {liveCalcPreview.toLocaleString()}</strong>
                    </div>
                    <button className="btn btn-success w-100">Record Harvest & Payroll</button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-md-8">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white fw-bold">Labourer Wage Payout Sheet</div>
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Labourer</th>
                        <th>Kilos</th>
                        <th>Rate/kg</th>
                        <th>Total Payout</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayrolls.map((pay) => (
                        <tr key={pay.id}>
                          <td>{new Date(pay.date).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</td>
                          <td className="fw-bold">{pay.labourer_name}</td>
                          <td>{pay.kilos_picked} kg</td>
                          <td>KES {pay.rate_per_kg}</td>
                          <td className="fw-bold text-success"> KES {parseFloat(pay.total_payout).toLocaleString()}</td>
                          <td>
                            <button className={`btn btn-sm ${pay.is_paid ? "btn-success" : "btn-outline-warning"}`}
                            disabled={pay.is_paid} 
                            onClick={() => togglePaidStatus(pay)}>
                              {pay.is_paid ? "Paid ✓" : "Mark Paid"}
                            </button>
                          </td>                         
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "originals" && (
          <>
            {/* 1. Original Expense Entries */}
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
                <span>🔒 Original Expense Entries (Immutable Audit Ledger)</span> 
                <span className="badge bg-dark">Read-Only • Cannot Be Edited or Deleted</span>
              </div>
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Date Logged</th>
                      <th>Original Title</th>
                      <th>Category</th>
                      <th>Original Amount</th>
                      <th>Dashboard Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {originalExpenses.map((ex) => (
                      <tr key={ex.id} className={ex.is_deleted ? "table-danger" : ""}>
                        <td>
                          {new Date(ex.date).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="fw-bold">{ex.title}</td>
                        <td>
                          <span className="badge bg-secondary">{ex.category}</span>
                        </td>
                        <td className="fw-bold">KES {parseFloat(ex.amount).toLocaleString()}</td>
                        <td>
                          {ex.is_deleted ? (
                            <span className="badge bg-danger">Deleted from Dashboard</span>
                          ) : (
                            <span className="badge bg-success">Active on Dashboard</span>  
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. Original Farm Input Purchases */}
            <div className="card shadow-sm border-0 mt-4">
              <div className="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
                <span>🔒 Original Farm Input Purchases (Immutable Stock Audit)</span>
                <span className="badge bg-dark">Read-Only • Full Stock History</span>
              </div>
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Date Logged</th>
                      <th>Input Name</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Unit Cost</th>
                      <th>Inventory Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {originalInputs.map((inp) => (
                      <tr key={inp.id} className={inp.is_deleted ? "table-danger" : ""}>
                        <td>
                          {new Date(inp.created_at).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="fw-bold">{inp.name}</td>
                        <td>{inp.category}</td>
                        <td>
                          {inp.quantity_in_stock} {inp.unit}
                        </td>
                        <td>KES {parseFloat(inp.unit_cost).toLocaleString()}</td>
                        <td>
                          {inp.is_deleted ? (
                            <span className="badge bg-danger">Voided by Manager</span>
                          ) : (
                            <span className="badge ng-success">Active in Store</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}