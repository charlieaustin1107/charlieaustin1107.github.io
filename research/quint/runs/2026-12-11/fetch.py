import requests,pandas as pd,json
H={'User-Agent':'Mozilla/5.0'}
def get(sym,iv,rng):
    r=requests.get(f'https://query1.finance.yahoo.com/v8/finance/chart/{sym}?interval={iv}&includePrePost=true&range={rng}',headers=H,timeout=30).json()['chart']['result'][0]
    q=r['indicators']['quote'][0]; return pd.DataFrame(q,index=pd.to_datetime(r['timestamp'],unit='s',utc=True)).dropna(subset=['close'])
get('MNQ=F','5m','60d').to_csv('data/MNQ_5m_new.csv'); get('MNQ=F','1d','10y').to_csv('data/MNQ_1d.csv')
get('^NDX','1h','2y').to_csv('data/NDX_1h.csv'); get('^NDX','1d','10y').to_csv('data/NDX_1d.csv')
