import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PageTitle, StatCard, Empty, Status, Modal } from '../components/UI';

describe('UI Shared Components', () => {
  it('renders PageTitle with eyebrow, title, subtitle, and actions', () => {
    render(
      <PageTitle
        eyebrow="Dashboard"
        title="Patient Portal"
        subtitle="Manage health records"
        actions={<button>New Booking</button>}
      />
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Patient Portal')).toBeInTheDocument();
    expect(screen.getByText('Manage health records')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New Booking' })).toBeInTheDocument();
  });

  it('renders StatCard with value and label', () => {
    render(
      <StatCard
        icon="bi-heart"
        label="Active Appointments"
        value="3"
        meta="+1 from yesterday"
        trend={true}
      />
    );

    expect(screen.getByText('Active Appointments')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('+1 from yesterday')).toHaveClass('positive');
  });

  it('renders Empty state with default and custom messages', () => {
    render(
      <Empty
        title="No Prescriptions Found"
        text="You have no active prescriptions at this time."
      />
    );

    expect(screen.getByText('No Prescriptions Found')).toBeInTheDocument();
    expect(screen.getByText('You have no active prescriptions at this time.')).toBeInTheDocument();
  });

  it('renders Status badge with formatted class', () => {
    const { container } = render(<Status>In Stock</Status>);
    const badge = container.querySelector('.status');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('status-in-stock');
    expect(badge).toHaveTextContent('In Stock');
  });

  it('renders Modal when open and handles close action', () => {
    const handleClose = vi.fn();
    render(
      <Modal open={true} onClose={handleClose} title="Appointment Details">
        <p>Doctor consultation details</p>
      </Modal>
    );

    expect(screen.getByText('Appointment Details')).toBeInTheDocument();
    expect(screen.getByText('Doctor consultation details')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /close modal/i });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('does not render Modal when open is false', () => {
    const { container } = render(
      <Modal open={false} onClose={() => {}} title="Hidden Modal">
        <p>Should not appear</p>
      </Modal>
    );
    expect(container).toBeEmptyDOMElement();
  });
});
