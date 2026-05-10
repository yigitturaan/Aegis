use anchor_lang::prelude::*;
use crate::constants::SEED_POLICY;
use crate::policies::PolicyConfig;

#[derive(Accounts)]
#[instruction(agent: Pubkey)]
pub struct ConfigurePolicy<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init_if_needed,
        payer = owner,
        space = 8 + PolicyConfig::SIZE,
        seeds = [SEED_POLICY, owner.key().as_ref(), agent.as_ref()],
        bump,
    )]
    pub policy_config: Account<'info, PolicyConfig>,

    pub system_program: Program<'info, System>,
}

pub fn handle_configure_policy(
    ctx: Context<ConfigurePolicy>,
    agent: Pubkey,
    daily_spending_limit: u64,
    weekly_spending_limit: u64,
    allowed_programs: Vec<Pubkey>,
    max_slippage_bps: u16,
    max_drawdown_pct: u8,
    initial_portfolio_value: u64,
) -> Result<()> {
    let config = &mut ctx.accounts.policy_config;

    config.owner = ctx.accounts.owner.key();
    config.agent = agent;
    config.daily_spending_limit = daily_spending_limit;
    config.weekly_spending_limit = weekly_spending_limit;
    config.max_slippage_bps = max_slippage_bps;
    config.max_drawdown_pct = max_drawdown_pct;
    config.initial_portfolio_value = initial_portfolio_value;

    if config.current_portfolio_value == 0 {
        config.current_portfolio_value = initial_portfolio_value;
    }

    let count = allowed_programs.len().min(8);
    config.allowed_count = count as u8;
    for i in 0..8 {
        config.allowed_programs[i] = if i < count {
            allowed_programs[i]
        } else {
            Pubkey::default()
        };
    }

    if config.last_window_reset == 0 {
        let clock = Clock::get()?;
        config.last_window_reset = clock.unix_timestamp;
    }

    config.bump = ctx.bumps.policy_config;

    Ok(())
}
