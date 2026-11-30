-- Dates (installment due days, "today", reports) are Baghdad dates, not UTC.
alter database postgres set timezone to 'Asia/Baghdad';
