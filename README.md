# KavachSync

**Will life insurance still cover the loan after an interest rate change?** KavachSync compares the outstanding loan balance with the death benefit month by month. It shows how much debt could remain after an eligible claim and how long repayment could continue after cover expires.

[Open the live simulator](https://kavachsync-loan-cover.fairydaisy32768.chatgpt.site/) · [Download the offline app](https://github.com/mahes-reddy332/Kavach-Sync/raw/refs/heads/main/KavachSync-Offline.html) · [Read the IdeationX project notes](docs/ideationx.md)

![KavachSync dashboard showing the loan controls, 26 months beyond cover and the gap between debt and life cover](docs/screenshots/dashboard.png)

## Try the three-step demo

Select **Pitch demo** near the top of the page. The example uses a ₹50 lakh loan, 20 years of cover and a death benefit that follows the original repayment schedule. The equated monthly instalment (EMI) starts at approximately ₹41,822.

| Demo step | Loan duration | Largest gap during cover after reset | Debt at cover expiry |
| --- | ---: | ---: | ---: |
| Start at 8% | 20 years | ₹0 | ₹0 |
| Raise the rate to 9% after five years and keep the EMI | 22 years 2 months | ₹9,63,401 | ₹9,70,662 |
| Raise the EMI to ₹44,388 at the reset | 20 years | ₹77,018 | ₹0 |

The adjusted EMI clears the debt by expiry. Yet after payment 168, the loan balance is ₹24,62,316 and the scheduled benefit is ₹23,85,298. The **₹77,018 gap** shows why checking the months before expiry matters.

![Claim timing slider at year 14 with the loan, benefit and uncovered amount](docs/screenshots/claim-month.png)

## Features

- **Loan controls** — Change the principal, term, original rate, revised rate, years already paid, monthly payment or one-time prepayment.
- **Life cover** — Compare a benefit based on the original schedule, a benefit that tracks the loan, or amounts entered from a certificate.
- **Claim timeline** — Move the slider to inspect a month or jump to the largest gap during cover after the reset.
- **Historical scenarios** — Apply a dated SBI benchmark change or RBI housing average change to the original rate. These are saved observations. The app models the entire change as one hypothetical reset. [Sources and dates](docs/ideationx.md#historical-rate-scenarios)
- **Scenario comparison** — Save a plan, adjust the inputs, then compare the outcomes or reload the saved plan. Saved plans clear on refresh.
- **Reports** — Open **Yearly repayment schedule** to see principal, interest and closing balances. Download the monthly CSV for spreadsheet analysis or use **Save report** to print a PDF.

![Comparison of the original and adjusted monthly payments after the rate increase](docs/screenshots/comparison.png)

<details>
<summary>Mobile screenshot · historical SBI rate change</summary>

The 1.10 percentage point benchmark rise takes the example rate from 8% to 9.10%. The simulator projects 29 months of repayment after cover expires.

<img src="docs/screenshots/mobile.png" width="320" alt="Mobile simulator with the SBI scenario and a projected balance of ₹10,79,018 at cover expiry">

</details>

## Run the app

**Offline** — Download [KavachSync-Offline.html](KavachSync-Offline.html) using GitHub’s download button and open it in Chrome or Edge. The file includes the app, styles, example image and historical observations.

**Windows** — Download and extract the repository. With Python 3.10+ installed, double-click [Start-Windows.bat](Start-Windows.bat). The launcher creates a virtual environment and installs Flask on first use. Keep the terminal open while using the app.

**Manual setup** — Clone the repository and create a virtual environment.

```sh
git clone https://github.com/mahes-reddy332/Kavach-Sync.git
cd Kavach-Sync
python -m venv .venv
```

Activate it with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS and Linux. Use `python3` to create the environment if required by your system.

```sh
python -m pip install -r requirements.txt
python app.py
```

Open [localhost on port 5050](http://127.0.0.1:5050/) if the browser does not open automatically. Press Ctrl+C in the terminal to stop Flask.

## Enter a certificate schedule

Under **EMI, prepayment & cover**, select **Enter certificate schedule**. Enter inclusive month ranges and benefit amounts in rupees, one row per period. This fictional example covers 20 years.

```text
0-59, 5000000
60-119, 3500000
120-179, 2200000
180-239, 1000000
```

Month 0 is inception. Month 1 is immediately after the first payment. For this example the benefit expires immediately after payment 240. The app checks for missing months, overlaps and invalid amounts. Enter only months and amounts. Calculations run locally in the browser.

## File guide

| File or folder | What to edit or use |
| --- | --- |
| [templates/index.html](templates/index.html) | Page structure, controls, guide and illustrations |
| [static/style.css](static/style.css) | Desktop, mobile and print layouts |
| [static/app.js](static/app.js) | Repayment calculations, benefit schedules, historical rates, chart, presets and CSV export |
| [static/repayment-example.png](static/repayment-example.png) | Reference image displayed in the guide |
| [app.py](app.py) and [requirements.txt](requirements.txt) | Local Flask server and Python dependency |
| [Start-Windows.bat](Start-Windows.bat) | Windows setup and launch |
| [test.cjs](test.cjs) | Regression checks for calculations, schedule validation, exports and historical rates |
| [build_offline.py](build_offline.py) | Packages the template, CSS, JavaScript and reference image into one HTML file |
| [KavachSync-Offline.html](KavachSync-Offline.html) | Generated standalone build for sharing or presenting |
| [docs/screenshots](docs/screenshots) | Images embedded in this README |
| [docs/ideationx.md](docs/ideationx.md) | Project rationale, official data sources and proposed pilot |

### Maintain and rebuild

Edit the files under `templates/` and `static/`. Run these commands from the repository root with Node.js 18+ and Python installed.

```sh
node test.cjs
python build_offline.py
```

Open the rebuilt HTML and run the demo. Commit the source changes and regenerated HTML together. When the interface changes, refresh the relevant screenshots under `docs/screenshots/`. Publishing the hosted site is a separate step.

## Model and limitations

Flask serves the page. JavaScript calculates monthly interest on the outstanding balance, applies any prepayment at the reset, and projects the remaining payments. The gap for a month is `max(0, loan balance − applicable death benefit)`.

The illustration assumes one rate reset, on-time payments, simultaneous loan and cover start dates, and an eligible claim. It excludes charges, taxes and later resets. The repayment horizon is capped at 1,200 months. Check the applicable benefit schedule and expiry with the insurer before using the results for a personal review.

KavachSync is an independent educational prototype for IdeationX. It has no connection to bank accounts or insurer systems and cannot change a loan or policy.
