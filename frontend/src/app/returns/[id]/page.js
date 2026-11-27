import RequestDetail from '@/components/RequestDetail';

export default async function ReturnDetailPage({ params }) {
  const { id } = await params;
  return <RequestDetail id={id} />;
}