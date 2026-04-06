import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { EntryStatus } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getTrialBalance(startDate?: Date, endDate?: Date, accountId?: string) {
    // Get all posted journal lines within date range with proper journal entry filtering
    console.log('Reports Query - startDate:', startDate, 'endDate:', endDate, 'accountId:', accountId);
    const normalizedEndDate = endDate
      ? new Date(
          endDate.getFullYear(),
          endDate.getMonth(),
          endDate.getDate(),
          23,
          59,
          59,
          999,
        )
      : undefined;
    
    const lines = await this.prisma.journalLine.findMany({
      where: {
        ...(accountId && { accountId }),
        journal: {
          status: 'POSTED',
          ...((startDate || normalizedEndDate) ? {
            entryDate: {
              ...(startDate && { gte: startDate }),
              ...(normalizedEndDate && { lte: normalizedEndDate })
            }
          } : {})
        }
      },
      include: {
        account: true,
        journal: true
      }
    });

    console.log('Reports - Found lines:', lines.length);
    console.log('Reports - Sample line:', lines[0]);

    // Aggregate by account
    const accountMap = new Map();

    for (const line of lines) {
      // Use real account data from Chart of Accounts
      const accountId = line.accountId;
      const accountCode = line.account.accountCode;
      const accountName = line.account.accountName;
      const accountType = line.account.accountType;
      const normalBalance = line.account.normalBalance;

      if (!accountMap.has(accountCode)) {
        accountMap.set(accountCode, {
          accountCode,
          accountName,
          accountType,
          normalBalance,
          debit: 0,
          credit: 0,
          balance: 0,
          lines: []
        });
      }

      const account = accountMap.get(accountCode);
      const debitAmount = Number(line.debitAmount);
      const creditAmount = Number(line.creditAmount);

      account.debit += debitAmount;
      account.credit += creditAmount;

      // Add line details for debugging/auditing
      account.lines.push({
        entryNumber: 'TEMP-' + line.id,
        entryDate: line.createdAt,
        description: line.description,
        debit: debitAmount,
        credit: creditAmount
      });
    }

    // Calculate balances based on normal balance
    const trialBalance = Array.from(accountMap.values()).map(account => {
      if (account.normalBalance === 'DEBIT') {
        account.balance = account.debit - account.credit;
      } else {
        account.balance = account.credit - account.debit;
      }
      
      // Remove lines array for cleaner response
      const { lines, ...accountData } = account;
      return accountData;
    });

    // Sort by account code
    trialBalance.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    // Calculate totals
    const totals = trialBalance.reduce(
      (acc, account) => {
        acc.totalDebit += account.debit;
        acc.totalCredit += account.credit;
        return acc;
      },
      { totalDebit: 0, totalCredit: 0 }
    );

    return {
      period: {
        startDate,
        endDate
      },
      accounts: trialBalance,
      totals,
      isBalanced: Math.abs(totals.totalDebit - totals.totalCredit) < 0.01
    };
  }

  async getIncomeStatement(startDate?: Date, endDate?: Date) {
    const trialBalance = await this.getTrialBalance(startDate, endDate);
    
    const revenue = trialBalance.accounts.filter(acc => acc.accountType === 'REVENUE');
    const expenses = trialBalance.accounts.filter(acc => acc.accountType === 'EXPENSE');

    const totalRevenue = revenue.reduce((sum, acc) => sum + acc.balance, 0);
    const totalExpenses = expenses.reduce((sum, acc) => sum + acc.balance, 0);
    const netIncome = totalRevenue - totalExpenses;

    return {
      period: trialBalance.period,
      revenue: {
        accounts: revenue,
        total: totalRevenue
      },
      expenses: {
        accounts: expenses,
        total: totalExpenses
      },
      netIncome
    };
  }

  async getBalanceSheet(startDate?: Date, endDate?: Date) {
    const trialBalance = await this.getTrialBalance(startDate, endDate);
    
    const assets = trialBalance.accounts.filter(acc => acc.accountType === 'ASSET');
    const liabilities = trialBalance.accounts.filter(acc => acc.accountType === 'LIABILITY');
    const equity = trialBalance.accounts.filter(acc => acc.accountType === 'EQUITY');

    const totalAssets = assets.reduce((sum, acc) => sum + acc.balance, 0);
    const totalLiabilities = liabilities.reduce((sum, acc) => sum + acc.balance, 0);
    const totalEquity = equity.reduce((sum, acc) => sum + acc.balance, 0);

    return {
      period: trialBalance.period,
      assets: {
        accounts: assets,
        total: totalAssets
      },
      liabilities: {
        accounts: liabilities,
        total: totalLiabilities
      },
      equity: {
        accounts: equity,
        total: totalEquity
      },
      totalLiabilitiesAndEquity: totalLiabilities + totalEquity,
      isBalanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01
    };
  }

  async getCashFlow(startDate?: Date, endDate?: Date) {
    const where: any = {
      deletedAt: null,
      ...(startDate || endDate
        ? {
            transactionDate: {
              ...(startDate ? { gte: startDate } : {}),
              ...(endDate ? { lte: endDate } : {}),
            },
          }
        : {}),
    };

    const txs = await this.prisma.bankTransaction.findMany({
      where,
      orderBy: { transactionDate: "desc" },
    });

    let inflows = 0;
    let outflows = 0;

    for (const t of txs) {
      const amt = Number(t.amount);
      if (t.type === "DEPOSIT") inflows += amt;
      else if (t.type === "WITHDRAW") outflows += amt;
    }

    return {
      period: { startDate, endDate },
      inflows,
      outflows,
      netCashFlow: inflows - outflows,
      transactions: txs,
    };
  }

  async getGeneralLedger(accountId?: string, startDate?: Date, endDate?: Date) {
    const whereClause: any = { status: EntryStatus.POSTED };
    
    if (startDate || endDate) {
      whereClause.entryDate = {};
      if (startDate) whereClause.entryDate.gte = startDate;
      if (endDate) whereClause.entryDate.lte = endDate;
    }

    const lines = await this.prisma.journalLine.findMany({
      where: {
        ...(Object.keys(whereClause).length > 0 && {
          journal: whereClause
        }),
        ...(accountId && { accountId })
      },
      include: {
        account: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Group by account for running balances
    const accountMap = new Map();
    
    for (const line of lines) {
      const accountId = line.accountId;
      
      if (!accountMap.has(accountId)) {
        accountMap.set(accountId, {
          accountId: accountId,
          lines: [],
          openingBalance: 0,
          closingBalance: 0
        });
        continue;
      }
      
      const account = accountMap.get(accountId);
      account.lines.push(line);
      
      // Update running totals
      const debitAmount = Number(line.debitAmount);
      const creditAmount = Number(line.creditAmount);
      
      // For now, assume all accounts are debit balance - fix later
      account.closingBalance += debitAmount - creditAmount;
    }

    return Array.from(accountMap.values());
  }
}
