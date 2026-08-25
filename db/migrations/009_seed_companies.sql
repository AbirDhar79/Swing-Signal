-- Sample reference companies so the mock BSE/NSE feed and capital-safeguard
-- rules have real data to work against out of the box. Replace/extend with
-- a real NSE/BSE master list later.
INSERT INTO companies (ticker, name, exchange, sector, market_cap_cr, avg_daily_liquidity_cr) VALUES
    ('RAILINFRA', 'Rail Infra Projects Ltd', 'NSE', 'Infrastructure', 3200.00, 12.50),
    ('DEFENCETEC', 'Defence Tech Systems Ltd', 'NSE', 'Defence', 5400.00, 22.00),
    ('PHARMALIFE', 'Pharmalife Formulations Ltd', 'BSE', 'Pharmaceuticals', 2100.00, 8.75),
    ('GREENPOWER', 'Green Power Renewables Ltd', 'NSE', 'Energy', 8900.00, 35.00),
    ('AUTOCOMP', 'Auto Components India Ltd', 'NSE', 'Auto Ancillary', 1450.00, 5.20),
    ('FINSERVE', 'Finserve Capital Ltd', 'BSE', 'Financial Services', 12000.00, 60.00),
    ('SMALLCAP1', 'Tiny Ventures Ltd', 'NSE', 'Textiles', 320.00, 0.40),
    ('MIDCONSTR', 'Mid Construction Corp Ltd', 'NSE', 'Construction', 690.00, 1.80),
    ('ITSERVE', 'IT Services Global Ltd', 'NSE', 'Information Technology', 15600.00, 88.00),
    ('CHEMWORKS', 'Chemworks Industries Ltd', 'BSE', 'Chemicals', 980.00, 3.10)
ON CONFLICT (ticker) DO NOTHING;
